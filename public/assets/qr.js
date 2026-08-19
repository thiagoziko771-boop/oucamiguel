/* ===========================================================
   Gerador de QR Code — modo byte, correção de erro M.

   Existe porque a gateway devolve só o "copia e cola" do PIX,
   sem imagem. O QR é desenhado aqui, no navegador, a partir
   dessa mesma string. Sem biblioteca externa: a página não
   carrega nada de fora.

   Uso:  desenharQr(elementoCanvas, texto)
   =========================================================== */

/* Para cada versão (1..20) no nível M:
   [codewords de correção por bloco, blocos g1, dados g1, blocos g2, dados g2] */
const QR_M = {
  1: [10, 1, 16, 0, 0],
  2: [16, 1, 28, 0, 0],
  3: [26, 1, 44, 0, 0],
  4: [18, 2, 32, 0, 0],
  5: [24, 2, 43, 0, 0],
  6: [16, 4, 27, 0, 0],
  7: [18, 4, 31, 0, 0],
  8: [22, 2, 38, 2, 39],
  9: [22, 3, 36, 2, 37],
  10: [26, 4, 43, 1, 44],
  11: [30, 1, 50, 4, 51],
  12: [22, 6, 36, 2, 37],
  13: [22, 8, 37, 1, 38],
  14: [24, 4, 40, 5, 41],
  15: [24, 5, 41, 5, 42],
  16: [28, 7, 45, 3, 46],
  17: [28, 10, 46, 1, 47],
  18: [26, 9, 43, 4, 44],
  19: [26, 3, 44, 11, 45],
  20: [26, 3, 41, 13, 42],
};

/* Centros dos padrões de alinhamento, por versão */
const ALINHAMENTO = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
  7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
  11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66],
  15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78],
  18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90],
};

/* Bits sobrando depois dos codewords, por versão */
const RESTO = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0,
  11: 0, 12: 0, 13: 0, 14: 3, 15: 3, 16: 3, 17: 3, 18: 3, 19: 3, 20: 3 };

/* ---------- aritmética do campo de Galois (GF 256) ---------- */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

const mult = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function polinomioGerador(grau) {
  let p = [1];
  for (let i = 0; i < grau; i++) {
    const novo = new Array(p.length + 1).fill(0);
    for (let j = 0; j < p.length; j++) {
      novo[j] ^= mult(p[j], EXP[i]);
      novo[j + 1] ^= p[j];
    }
    p = novo;
  }
  return p;
}

function correcao(dados, quantidade) {
  const gerador = polinomioGerador(quantidade);
  const resto = new Array(quantidade).fill(0);

  for (const byte of dados) {
    const fator = byte ^ resto[0];
    resto.shift();
    resto.push(0);
    if (fator !== 0) {
      for (let i = 0; i < quantidade; i++) {
        resto[i] ^= mult(gerador[i + 1], fator);
      }
    }
  }
  return resto;
}

/* ---------- codificação ---------- */
function escolherVersao(tamanhoEmBytes) {
  for (let v = 1; v <= 20; v++) {
    const [ec, b1, d1, b2, d2] = QR_M[v];
    const totalDados = b1 * d1 + b2 * d2;
    const cabecalho = v <= 9 ? 2 : 3; // 4 bits de modo + 8 ou 16 de contagem
    if (tamanhoEmBytes + cabecalho <= totalDados) return v;
  }
  throw new Error('texto grande demais para o QR');
}

function montarCodewords(bytes, versao) {
  const [ec, b1, d1, b2, d2] = QR_M[versao];
  const totalDados = b1 * d1 + b2 * d2;

  const bits = [];
  const empurrar = (valor, quantidade) => {
    for (let i = quantidade - 1; i >= 0; i--) bits.push((valor >> i) & 1);
  };

  empurrar(4, 4);                                   // modo byte
  empurrar(bytes.length, versao <= 9 ? 8 : 16);     // contagem
  bytes.forEach((b) => empurrar(b, 8));

  // terminador e alinhamento em byte
  for (let i = 0; i < 4 && bits.length < totalDados * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);

  const dados = [];
  for (let i = 0; i < bits.length; i += 8) {
    dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  }
  // preenchimento padrão até completar a capacidade
  const enchimento = [0xec, 0x11];
  let k = 0;
  while (dados.length < totalDados) dados.push(enchimento[k++ % 2]);

  // divide em blocos, calcula correção e intercala
  const blocos = [];
  let pos = 0;
  for (let i = 0; i < b1; i++) { blocos.push(dados.slice(pos, pos + d1)); pos += d1; }
  for (let i = 0; i < b2; i++) { blocos.push(dados.slice(pos, pos + d2)); pos += d2; }

  const correcoes = blocos.map((b) => correcao(b, ec));

  const saida = [];
  const maiorBloco = Math.max(...blocos.map((b) => b.length));
  for (let i = 0; i < maiorBloco; i++) {
    blocos.forEach((b) => { if (i < b.length) saida.push(b[i]); });
  }
  for (let i = 0; i < ec; i++) {
    correcoes.forEach((c) => saida.push(c[i]));
  }
  return saida;
}

/* ---------- desenho da matriz ---------- */
function novaMatriz(lado) {
  return Array.from({ length: lado }, () => new Array(lado).fill(null));
}

function porFuncionais(m, versao) {
  const lado = m.length;

  const finder = (linha, coluna) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const y = linha + i, x = coluna + j;
        if (y < 0 || y >= lado || x < 0 || x >= lado) continue;
        const borda = i === 0 || i === 6 || j === 0 || j === 6;
        const miolo = i >= 2 && i <= 4 && j >= 2 && j <= 4;
        m[y][x] = borda || miolo ? 1 : 0;
      }
    }
  };
  finder(0, 0); finder(0, lado - 7); finder(lado - 7, 0);

  // linhas de tempo
  for (let i = 8; i < lado - 8; i++) {
    m[6][i] = i % 2 === 0 ? 1 : 0;
    m[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // alinhamento
  const centros = ALINHAMENTO[versao];
  centros.forEach((linha) => {
    centros.forEach((coluna) => {
      if (m[linha][coluna] !== null) return; // não pisa nos finders
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const borda = Math.abs(i) === 2 || Math.abs(j) === 2;
          m[linha + i][coluna + j] = borda || (i === 0 && j === 0) ? 1 : 0;
        }
      }
    });
  });

  m[4 * versao + 9][8] = 1; // módulo sempre escuro

  // reserva das áreas de formato
  for (let i = 0; i < 9; i++) {
    if (m[8][i] === null) m[8][i] = 0;
    if (m[i][8] === null) m[i][8] = 0;
  }
  for (let i = 0; i < 8; i++) {
    if (m[8][lado - 1 - i] === null) m[8][lado - 1 - i] = 0;
    if (m[lado - 1 - i][8] === null) m[lado - 1 - i][8] = 0;
  }
  if (versao >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        m[lado - 11 + j][i] = 0;
        m[i][lado - 11 + j] = 0;
      }
    }
  }
}

function ehFuncional(versao, lado, linha, coluna) {
  const m = novaMatriz(lado);
  porFuncionais(m, versao);
  return m[linha][coluna] !== null;
}

function colocarDados(m, codewords, mascara, reservado) {
  const lado = m.length;
  const bits = [];
  codewords.forEach((c) => { for (let i = 7; i >= 0; i--) bits.push((c >> i) & 1); });

  let indice = 0;
  let subindo = true;

  for (let colunaBase = lado - 1; colunaBase > 0; colunaBase -= 2) {
    if (colunaBase === 6) colunaBase = 5; // a coluna 6 é linha de tempo
    for (let passo = 0; passo < lado; passo++) {
      const linha = subindo ? lado - 1 - passo : passo;
      for (let d = 0; d < 2; d++) {
        const coluna = colunaBase - d;
        if (reservado[linha][coluna]) continue;
        const bit = indice < bits.length ? bits[indice++] : 0;
        m[linha][coluna] = bit ^ (aplicarMascara(mascara, linha, coluna) ? 1 : 0);
      }
    }
    subindo = !subindo;
  }
}

function aplicarMascara(n, linha, coluna) {
  switch (n) {
    case 0: return (linha + coluna) % 2 === 0;
    case 1: return linha % 2 === 0;
    case 2: return coluna % 3 === 0;
    case 3: return (linha + coluna) % 3 === 0;
    case 4: return (Math.floor(linha / 2) + Math.floor(coluna / 3)) % 2 === 0;
    case 5: return ((linha * coluna) % 2) + ((linha * coluna) % 3) === 0;
    case 6: return (((linha * coluna) % 2) + ((linha * coluna) % 3)) % 2 === 0;
    default: return (((linha + coluna) % 2) + ((linha * coluna) % 3)) % 2 === 0;
  }
}

/* Formato: nível M (bits 00) + máscara, com BCH(15,5) e XOR 0x5412 */
function porFormato(m, mascara) {
  const lado = m.length;
  let dados = (0 << 3) | mascara;   // 00 = nível M
  let resto = dados;
  for (let i = 0; i < 10; i++) {
    resto = (resto << 1) ^ ((resto >> 9) * 0x537);
  }
  const bits = ((dados << 10) | resto) ^ 0x5412;

  for (let i = 0; i < 15; i++) {
    const bit = (bits >> i) & 1;
    if (i < 6) m[i][8] = bit;
    else if (i < 8) m[i + 1][8] = bit;
    else if (i === 8) m[8][7] = bit;
    else m[8][14 - i] = bit;

    if (i < 8) m[8][lado - 1 - i] = bit;
    else m[lado - 15 + i][8] = bit;
  }
}

/* Versão (só para 7 ou mais), com BCH(18,6) */
function porVersao(m, versao) {
  if (versao < 7) return;
  const lado = m.length;
  let resto = versao;
  for (let i = 0; i < 12; i++) {
    resto = (resto << 1) ^ ((resto >> 11) * 0x1f25);
  }
  const bits = (versao << 12) | resto;

  for (let i = 0; i < 18; i++) {
    const bit = (bits >> i) & 1;
    const linha = Math.floor(i / 3);
    const coluna = lado - 11 + (i % 3);
    m[linha][coluna] = bit;
    m[coluna][linha] = bit;
  }
}

/* ---------- escolha da máscara ---------- */
function penalidade(m) {
  const lado = m.length;
  let total = 0;

  const contarLinha = (pegar) => {
    for (let a = 0; a < lado; a++) {
      let anterior = -1, repetidos = 0;
      for (let b = 0; b < lado; b++) {
        const v = pegar(a, b);
        if (v === anterior) {
          repetidos++;
          if (repetidos === 5) total += 3;
          else if (repetidos > 5) total += 1;
        } else {
          anterior = v; repetidos = 1;
        }
      }
    }
  };
  contarLinha((a, b) => m[a][b]);
  contarLinha((a, b) => m[b][a]);

  for (let i = 0; i < lado - 1; i++) {
    for (let j = 0; j < lado - 1; j++) {
      const s = m[i][j] + m[i][j + 1] + m[i + 1][j] + m[i + 1][j + 1];
      if (s === 0 || s === 4) total += 3;
    }
  }

  const alvo1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const alvo2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  const bate = (pegar, a, b) =>
    alvo1.every((v, k) => pegar(a, b + k) === v) || alvo2.every((v, k) => pegar(a, b + k) === v);

  for (let i = 0; i < lado; i++) {
    for (let j = 0; j <= lado - 11; j++) {
      if (bate((x, y) => m[x][y], i, j)) total += 40;
      if (bate((x, y) => m[y][x], i, j)) total += 40;
    }
  }

  let escuros = 0;
  m.forEach((linha) => linha.forEach((v) => { if (v) escuros++; }));
  const porcento = (escuros * 100) / (lado * lado);
  total += Math.floor(Math.abs(porcento - 50) / 5) * 10;

  return total;
}

/* ---------- fachada ---------- */
function gerarMatrizQr(texto) {
  const bytes = Array.from(new TextEncoder().encode(texto));
  const versao = escolherVersao(bytes.length);
  const lado = versao * 4 + 17;
  const codewords = montarCodewords(bytes, versao);

  // marca quais posições são funcionais (não recebem dados)
  const molde = novaMatriz(lado);
  porFuncionais(molde, versao);
  const reservado = molde.map((linha) => linha.map((v) => v !== null));

  let melhor = null;
  for (let mascara = 0; mascara < 8; mascara++) {
    const m = novaMatriz(lado);
    porFuncionais(m, versao);
    colocarDados(m, codewords, mascara, reservado);
    porFormato(m, mascara);
    porVersao(m, versao);
    const nota = penalidade(m);
    if (!melhor || nota < melhor.nota) melhor = { m, nota, mascara };
  }
  return { matriz: melhor.m, versao, mascara: melhor.mascara };
}

/* Desenha no <canvas>, com a margem branca de 4 módulos que a
   norma exige — sem ela muitos leitores não enxergam o código. */
function desenharQr(canvas, texto) {
  const { matriz, versao } = gerarMatrizQr(texto);
  const lado = matriz.length;
  const margem = 4;
  const total = lado + margem * 2;
  const escala = Math.max(2, Math.floor(canvas.width / total)) || 4;

  canvas.width = total * escala;
  canvas.height = total * escala;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';

  for (let i = 0; i < lado; i++) {
    for (let j = 0; j < lado; j++) {
      if (matriz[i][j]) {
        ctx.fillRect((j + margem) * escala, (i + margem) * escala, escala, escala);
      }
    }
  }
  return { versao, modulos: lado };
}
