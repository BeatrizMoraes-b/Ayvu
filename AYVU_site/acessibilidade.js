
document.addEventListener('DOMContentLoaded', () => {

  // elements

  const botao = document.getElementById('botao-acessibilidade');
  const painel = document.getElementById('painel-acessibilidade');
  const fechar = document.getElementById('fechar-acessibilidade');

  const btnLer = document.getElementById('btnLerTextoSite');
  const btnParar = document.getElementById('btnPararTextoSite');
  const btnSalvar = document.getElementById('btnSalvarAcessibilidade');

  const velocidade = document.getElementById('velocidadeFala');
  const valorVelocidade = document.getElementById('valorVelocidade');

  const vozGenero = document.getElementById('vozGenero');
  const filtroDaltonismo = document.getElementById('filtroDaltonismo');

  const status = document.getElementById('statusAcessibilidade');

  // Verifica presença html

  if (
    !botao || !painel || !fechar ||
    !btnLer || !btnParar || !btnSalvar ||
    !velocidade || !vozGenero ||
    !filtroDaltonismo || !status
  ) {
    console.error('Elementos do widget Ayvu não encontrados.');
    return;
  }

  // Prefs

  const preferenciasPadrao = {
    velocidadeFala: 1,
    vozGenero: 'padrao',
    contraste: 'normal'
  };

  let preferencias = { ...preferenciasPadrao };

  try {
    const salvas = JSON.parse(
      localStorage.getItem('preferenciasAcessibilidade')
    );

    if (salvas) {
      preferencias = {
        ...preferenciasPadrao,
        ...salvas
      };
    }
  } catch (erro) {
    console.warn('Erro ao carregar preferências:', erro);
  }

  // Painel

  function abrirPainel() {
    painel.hidden = false;
    painel.setAttribute('aria-hidden', 'false');

    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar recursos de acessibilidade');
  }

  function fecharPainel() {
    painel.hidden = true;
    painel.setAttribute('aria-hidden', 'true');

    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir recursos de acessibilidade');
  }

  botao.addEventListener('click', (evento) => {
    evento.stopPropagation();

    if (painel.hidden) {
      abrirPainel();
    } else {
      fecharPainel();
    }
  });

  fechar.addEventListener('click', (evento) => {
    evento.stopPropagation();
    fecharPainel();
    botao.focus();
  });

  

  document.addEventListener('click', (evento) => {

    if (
      !painel.hidden &&
      !painel.contains(evento.target) &&
      !botao.contains(evento.target)
    ) {
      fecharPainel();
    }

  });

  // Esc

  document.addEventListener('keydown', (evento) => {

    if (evento.key === 'Escape' && !painel.hidden) {
      fecharPainel();
      botao.focus();
    }

  });

  // carregar os controles

  velocidade.value = preferencias.velocidadeFala;

  valorVelocidade.textContent =
    Number(preferencias.velocidadeFala).toFixed(1) + 'x';

  vozGenero.value = preferencias.vozGenero;
  filtroDaltonismo.value = preferencias.contraste;

  // filtros

  function aplicarFiltro(tipo) {

    const blocos = document.querySelectorAll('.site-header, main, .site-footer');

    let filtro = 'none';

    switch (tipo) {

      case 'protanopia':
        filtro = 'contrast(120%) saturate(80%)';
        break;

      case 'deuteranopia':
        filtro = 'contrast(110%) brightness(105%)';
        break;

      case 'tritanopia':
        filtro = 'hue-rotate(45deg)';
        break;

      default:
        filtro = 'none';
    }

    blocos.forEach((bloco) => {
      bloco.style.filter = filtro;
    });

  }

  filtroDaltonismo.addEventListener('change', () => {

    preferencias.contraste = filtroDaltonismo.value;

    aplicarFiltro(preferencias.contraste);

    status.textContent = 'Filtro visual atualizado.';

  });

  // Velocidade

  velocidade.addEventListener('input', () => {

    const valor = parseFloat(velocidade.value);

    preferencias.velocidadeFala = valor;

    valorVelocidade.textContent = valor.toFixed(1) + 'x';

  });

  // personalizacao

  vozGenero.addEventListener('change', () => {

    preferencias.vozGenero = vozGenero.value;

    status.textContent = 'Preferência de voz atualizada.';

  });

  // Leitura

  function selecionarTextoPrincipal() {

    const blocos = document.querySelectorAll('main');

    const textos = Array.from(blocos)
      .map((bloco) => {

        const clone = bloco.cloneNode(true);

        // não fazer a leitura dos textos de controles e elementos ocultos

        clone.querySelectorAll(
          'button, input, select, textarea, [hidden], script, style'
        ).forEach((elemento) => elemento.remove());

        return clone.innerText.trim();

      })
      .filter((texto) => texto.length > 0);

    return textos.join('\n\n');

  }

 // function que inicia a leitura

  function falarTexto(texto) {

    if (!('speechSynthesis' in window)) {
      status.textContent = 'Seu navegador não suporta leitura de texto.';
      return;
    }

    if (!texto || texto.trim() === '') {
      status.textContent = 'Nenhum conteúdo encontrado para leitura.';
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(texto);

    utterance.lang = 'pt-BR';
    utterance.rate = preferencias.velocidadeFala;

    const selecionarVoz = () => {

      const vozes = window.speechSynthesis.getVoices();

      const vozesPortugues = vozes.filter((voz) =>
        voz.lang.toLowerCase().startsWith('pt')
      );

      let vozSelecionada = null;

      if (preferencias.vozGenero === 'feminino') {

        vozSelecionada = vozesPortugues.find((voz) =>
          /female|feminina|francisca|maria|luciana/i.test(voz.name)
        );

      } else if (preferencias.vozGenero === 'masculino') {

        vozSelecionada = vozesPortugues.find((voz) =>
          /male|masculina|masculino/i.test(voz.name)
        );

      } else {

        vozSelecionada = vozesPortugues.find((voz) => voz.default);

      }

      if (vozSelecionada) {
        utterance.voice = vozSelecionada;
      }

      utterance.onstart = () => {
        status.textContent = 'Realizando leitura do texto.';
      };

      utterance.onend = () => {
        status.textContent = 'Leitura finalizada.';
      };

      utterance.onerror = () => {
        status.textContent = 'Não foi possível realizar a leitura.';
      };

      window.speechSynthesis.speak(utterance);

    };

    const vozesDisponiveis = window.speechSynthesis.getVoices();

    if (vozesDisponiveis.length > 0) {
      selecionarVoz();
    } else {
      window.speechSynthesis.addEventListener(
        'voiceschanged',
        selecionarVoz,
        { once: true }
      );
    }

  }

  btnLer.addEventListener('click', (evento) => {

    evento.stopPropagation();

    const texto = selecionarTextoPrincipal();

    falarTexto(texto);

  });

  // Parar

  btnParar.addEventListener('click', (evento) => {

    evento.stopPropagation();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      status.textContent = 'Leitura interrompida.';
    }

  });

  // salvar pref.

  btnSalvar.addEventListener('click', (evento) => {

    evento.stopPropagation();

    try {

      localStorage.setItem(
        'preferenciasAcessibilidade',
        JSON.stringify(preferencias)
      );

      status.textContent = 'Preferências salvas com sucesso!';

      fecharPainel();
      botao.focus();

    } catch (erro) {

      status.textContent = 'Não foi possível salvar as preferências.';

      console.error(erro);

    }

  });

  // Aplicar filtro

  aplicarFiltro(preferencias.contraste);

});
