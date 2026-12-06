(function () {
  var hoje = new Date();
  var mes = hoje.getMonth();
  var dia = hoje.getDate();
  if (!(mes === 11 || (mes === 0 && dia <= 6))) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var CORES = ["#d49653", "#d9453b", "#f6e7c6", "#58a46f"];
  var RAMOS = [
    [[0.58, 0.3]],
    [[0.38, 0.26], [0.68, 0.22]],
    [],
    [[0.6, 0.34], [0.88, 0.13]]
  ];
  var CLASSES = [
    { max: 15, base: 16 },
    { max: 23, base: 24 },
    { max: 999, base: 36 }
  ];
  var consultaMovimento = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function limitar(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor));
  }

  function criarSvg(nome, atributos) {
    var no = document.createElementNS(SVG_NS, nome);
    for (var chave in atributos) no.setAttribute(chave, atributos[chave]);
    return no;
  }

  function lampada(x, y, cor, indice) {
    var grupo = criarSvg("g", {
      class: "natal-luz natal-luz-" + (indice % 3),
      transform: "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")"
    });
    grupo.appendChild(criarSvg("circle", { cx: 0, cy: 4.6, r: 7.5, fill: cor, opacity: 0.3 }));
    grupo.appendChild(criarSvg("rect", { x: -1.4, y: -0.4, width: 2.8, height: 2.4, rx: 0.6, fill: "#1b1815" }));
    grupo.appendChild(criarSvg("ellipse", { cx: 0, cy: 4.6, rx: 2.5, ry: 3.2, fill: cor }));
    grupo.appendChild(criarSvg("ellipse", { cx: -0.8, cy: 3.7, rx: 0.65, ry: 1, fill: "#ffffff", opacity: 0.55 }));
    return grupo;
  }

  function montarLuzes() {
    var caixa = document.createElement("div");
    caixa.className = "natal-luzes";
    caixa.setAttribute("aria-hidden", "true");
    document.body.appendChild(caixa);

    var larguraAtual = 0;
    var espera = 0;

    function desenhar() {
      var largura = document.documentElement.clientWidth;
      if (!largura || largura === larguraAtual) return;
      larguraAtual = largura;

      var vao = largura < 600 ? 84 : largura > 1400 ? 150 : 120;
      var vaos = Math.max(2, Math.round(largura / vao));
      var passo = largura / vaos;
      var topo = 3;
      var caida = 5;
      var posicoes = [0.14, 0.38, 0.62, 0.86];
      var caminho = "M0 " + topo;
      var lampadas = criarSvg("g", {});
      var indice = 0;

      for (var i = 0; i < vaos; i++) {
        var inicio = passo * i;
        caminho +=
          " Q" + (inicio + passo / 2).toFixed(1) + " " + (topo + caida * 2) +
          " " + (inicio + passo).toFixed(1) + " " + topo;
        for (var j = 0; j < posicoes.length; j++) {
          var t = posicoes[j];
          var x = inicio + passo * t;
          var y = topo + 4 * caida * t * (1 - t);
          lampadas.appendChild(lampada(x, y, CORES[indice % CORES.length], indice));
          indice++;
        }
      }

      var svg = criarSvg("svg", { viewBox: "0 0 " + largura + " 18", preserveAspectRatio: "none" });
      svg.appendChild(criarSvg("path", { d: caminho, class: "natal-fio" }));
      svg.appendChild(lampadas);
      while (caixa.firstChild) caixa.removeChild(caixa.firstChild);
      caixa.appendChild(svg);
    }

    window.addEventListener("resize", function () {
      clearTimeout(espera);
      espera = setTimeout(desenhar, 120);
    });
    desenhar();
  }

  function desenharCristal(tipo, px) {
    var tela = document.createElement("canvas");
    tela.width = px;
    tela.height = px;
    var g = tela.getContext("2d");
    var raio = px * 0.44;
    var traco = Math.max(1, px * 0.062);
    g.translate(px / 2, px / 2);
    g.lineCap = "round";
    g.lineJoin = "round";

    function hexagono(fator) {
      for (var i = 0; i < 6; i++) {
        var angulo = (i * Math.PI) / 3 - Math.PI / 2;
        var x = Math.cos(angulo) * raio * fator;
        var y = Math.sin(angulo) * raio * fator;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    }

    function tracar(cor, largura) {
      g.strokeStyle = cor;
      g.lineWidth = largura;
      g.beginPath();
      for (var i = 0; i < 6; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        g.moveTo(0, 0);
        g.lineTo(0, -raio * (tipo === 2 ? 0.92 : 1));
        var ramos = RAMOS[tipo];
        for (var k = 0; k < ramos.length; k++) {
          var posicao = ramos[k][0] * raio;
          var comprimento = ramos[k][1] * raio;
          g.moveTo(0, -posicao);
          g.lineTo(-comprimento * 0.866, -posicao - comprimento * 0.5);
          g.moveTo(0, -posicao);
          g.lineTo(comprimento * 0.866, -posicao - comprimento * 0.5);
        }
        g.restore();
      }
      if (tipo === 2) {
        hexagono(0.62);
        hexagono(0.3);
      }
      g.stroke();
    }

    tracar("rgba(66, 92, 124, 0.3)", traco * 1.9);
    tracar("rgba(255, 255, 255, 0.98)", traco);
    return tela;
  }

  function desenharPonto(px) {
    var tela = document.createElement("canvas");
    tela.width = px;
    tela.height = px;
    var g = tela.getContext("2d");
    var gradiente = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    gradiente.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    gradiente.addColorStop(0.45, "rgba(255, 255, 255, 0.7)");
    gradiente.addColorStop(1, "rgba(255, 255, 255, 0)");
    g.fillStyle = gradiente;
    g.beginPath();
    g.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2);
    g.fill();
    return tela;
  }

  function montarNeve() {
    var tela = document.createElement("canvas");
    tela.className = "natal-neve";
    tela.setAttribute("aria-hidden", "true");
    var ctx = tela.getContext("2d");
    if (!ctx) return;
    document.body.appendChild(tela);

    var flocos = [];
    var sprites = null;
    var dpr = 0;
    var largura = 0;
    var altura = 0;
    var fator = 1;
    var rodando = false;
    var quadroId = 0;
    var ultimo = 0;
    var amostras = 0;
    var soma = 0;
    var ajustes = 0;
    var espera = 0;

    function construirSprites() {
      return CLASSES.map(function (classe) {
        var px = Math.ceil(classe.base * dpr);
        return [desenharPonto(px), desenharCristal(0, px), desenharCristal(1, px), desenharCristal(2, px), desenharCristal(3, px)];
      });
    }

    function classeDe(tamanho) {
      for (var i = 0; i < CLASSES.length; i++) if (tamanho < CLASSES[i].max) return i;
      return CLASSES.length - 1;
    }

    function sortearForma(tamanho) {
      if (tamanho < 13) return Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * 2);
      if (tamanho > 22) return Math.random() < 0.5 ? 2 : 4;
      return 1 + Math.floor(Math.random() * 4);
    }

    function criar(espalhar) {
      var tamanho = 9 + Math.pow(Math.random(), 1.8) * 24;
      var classe = classeDe(tamanho);
      var forma = sortearForma(tamanho);
      return {
        x: Math.random() * largura,
        y: espalhar ? Math.random() * altura : -tamanho - Math.random() * 60,
        tam: tamanho,
        vy: 18 + tamanho * 2.4 + Math.random() * 12,
        alfa: 0.42 + ((tamanho - 9) / 24) * 0.43,
        amp: 8 + Math.random() * 18,
        freq: 0.35 + Math.random() * 0.55,
        fase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.65),
        classe: classe,
        forma: forma
      };
    }

    function quantidadeAlvo() {
      var alvo = limitar(Math.round((largura * altura) / 16000), 30, 110);
      if (largura < 768) alvo = Math.round(alvo * 0.6);
      return Math.max(18, Math.round(alvo * fator));
    }

    function ajustarQuantidade() {
      var alvo = quantidadeAlvo();
      while (flocos.length < alvo) flocos.push(criar(true));
      if (flocos.length > alvo) flocos.length = alvo;
    }

    function medirTela() {
      var novoDpr = Math.min(window.devicePixelRatio || 1, 2);
      var caixa = tela.getBoundingClientRect();
      var novaLargura = Math.round(caixa.width);
      var novaAltura = Math.round(caixa.height);
      if (!novaLargura || !novaAltura) return;
      var mudouDpr = novoDpr !== dpr;
      if (novaLargura === largura && novaAltura === altura && !mudouDpr) return;

      var escala = largura ? novaLargura / largura : 1;
      dpr = novoDpr;
      largura = novaLargura;
      altura = novaAltura;
      tela.width = Math.round(largura * dpr);
      tela.height = Math.round(altura * dpr);
      if (mudouDpr || !sprites) sprites = construirSprites();

      for (var i = 0; i < flocos.length; i++) {
        flocos[i].x *= escala;
        if (flocos[i].y > altura) flocos[i].y = Math.random() * altura;
      }
      ajustarQuantidade();
    }

    function atualizar(dt, agora) {
      var vento = Math.sin(agora / 6500) * 12 + 6;
      for (var i = 0; i < flocos.length; i++) {
        var f = flocos[i];
        f.y += f.vy * dt;
        f.x += vento * dt * (0.4 + f.tam / 30);
        f.fase += f.freq * dt;
        f.rot += f.vrot * dt;
        if (f.y - f.tam > altura) {
          flocos[i] = criar(false);
        } else if (f.x > largura + 60) {
          f.x = -60;
        } else if (f.x < -60) {
          f.x = largura + 60;
        }
      }
    }

    function pintar() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, tela.width, tela.height);
      for (var i = 0; i < flocos.length; i++) {
        var f = flocos[i];
        var cos = Math.cos(f.rot) * dpr;
        var sen = Math.sin(f.rot) * dpr;
        ctx.setTransform(cos, sen, -sen, cos, (f.x + Math.sin(f.fase) * f.amp) * dpr, f.y * dpr);
        ctx.globalAlpha = f.alfa;
        ctx.drawImage(sprites[f.classe][f.forma], -f.tam / 2, -f.tam / 2, f.tam, f.tam);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function medirDesempenho(bruto) {
      if (ajustes >= 2 || bruto > 0.5) return;
      amostras++;
      if (amostras <= 30) return;
      soma += bruto;
      if (amostras < 120) return;
      if (soma / 90 > 0.028) {
        fator *= 0.55;
        ajustarQuantidade();
      }
      amostras = 0;
      soma = 0;
      ajustes++;
    }

    function quadro(agora) {
      quadroId = requestAnimationFrame(quadro);
      var bruto = (agora - ultimo) / 1000;
      ultimo = agora;
      medirDesempenho(bruto);
      atualizar(Math.min(bruto, 0.05), agora);
      pintar();
    }

    function permitido() {
      return !(consultaMovimento && consultaMovimento.matches) && !document.hidden;
    }

    function iniciar() {
      if (rodando || !permitido()) return;
      rodando = true;
      ultimo = performance.now();
      quadroId = requestAnimationFrame(quadro);
    }

    function parar() {
      rodando = false;
      cancelAnimationFrame(quadroId);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, tela.width, tela.height);
    }

    function sincronizar() {
      if (permitido()) iniciar();
      else parar();
    }

    window.addEventListener("resize", function () {
      clearTimeout(espera);
      espera = setTimeout(medirTela, 150);
    });
    document.addEventListener("visibilitychange", sincronizar);
    if (consultaMovimento) {
      if (consultaMovimento.addEventListener) consultaMovimento.addEventListener("change", sincronizar);
      else if (consultaMovimento.addListener) consultaMovimento.addListener(sincronizar);
    }

    medirTela();
    sincronizar();
  }

  function iniciarDecoracao() {
    if (!document.body) return;
    montarLuzes();
    montarNeve();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciarDecoracao);
  else iniciarDecoracao();
})();
