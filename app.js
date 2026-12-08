const form = document.querySelector('#lead');
const business = document.querySelector('#negocio');
const goals = document.querySelector('#objetivos');
const selling = document.querySelector('#vende-online');
const starting = document.querySelector('#ainda-nao-vende');
const channels = [...selling.querySelectorAll('[name="canais"]')];
const step = document.querySelector('#etapa');
const aviso = document.querySelector('#aviso');
const modalStatus = document.querySelector('#aviso-etapa-2');
const enviar = document.querySelector('#enviar');
const voltar = document.querySelector('#voltar');
const fechar = document.querySelector('#fechar-objetivos');
const dialogBody = goals.querySelector('.lead-dialog-body');
const endpoint = 'https://script.google.com/macros/s/AKfycbx0eNTHDfdDY9E5iAmtT6ph4ONPJ8jPdDzxPVmk9VDMvoDYORo20gQVwtKd9v3Qxjtj/exec';
const landingParams = new URLSearchParams(window.location.search);
const landingPath = window.location.pathname.replace(/\/$/, '');
const instagramPlacements = new Map([
  ['/bio', 'link-perfil'],
  ['/stories', 'sticker-link'],
  ['/feed', 'link-feed'],
]);
const hasExplicitUtm = [...landingParams].some(([name, value]) => name.startsWith('utm_') && value.trim());
const instagramContent = instagramPlacements.get(landingPath);
let routeAttribution = {};
if (instagramContent) {
  routeAttribution = {
    utm_source: 'instagram',
    utm_medium: 'organic-social',
    utm_campaign: 'consultoria-gratuita',
    utm_content: instagramContent,
    utm_term: landingPath.slice(1),
  };
} else if (landingPath === '/whatsapp') {
  routeAttribution = {
    utm_source: 'whatsapp',
    utm_medium: 'mensagem',
    utm_campaign: 'consultoria-gratuita',
  };
} else if (!landingPath && !hasExplicitUtm) {
  const referrerHost = document.referrer ? new URL(document.referrer).hostname : '';
  const isGitHubReferral = referrerHost === 'github.com' || referrerHost.endsWith('.github.com');
  routeAttribution = {
    utm_source: isGitHubReferral ? 'github' : '(direct)',
    utm_medium: isGitHubReferral ? 'referral' : '(none)',
    utm_campaign: 'consultoria-gratuita',
    utm_content: 'link-principal',
  };
}
for (const [name, value] of Object.entries(routeAttribution)) {
  if (!landingParams.get(name)?.trim()) landingParams.set(name, value);
}
const attribution = Object.fromEntries(
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
    .map(name => [name, landingParams.get(name)?.trim().slice(0, 255)])
    .filter(([, value]) => value)
);
let enviando = false;
let concluido = false;
let idEnvio;

function showStep(number) {
  const isFirstStep = number === 1;
  business.disabled = !isFirstStep;
  const activeBranch = form.elements.vende.value === 'Sim' ? selling : starting;
  for (const branch of [selling, starting]) {
    branch.hidden = branch.disabled = isFirstStep || branch !== activeBranch;
  }
  validateChannels();
  modalStatus.textContent = '';
  if (isFirstStep) {
    goals.close();
    document.querySelector('#continuar').focus();
  } else {
    aviso.textContent = '';
    goals.showModal();
    dialogBody.scrollTop = 0;
    activeBranch.querySelector('legend').focus({ preventScroll: true });
  }
}

function validateChannels() {
  channels[0].setCustomValidity(selling.disabled || channels.some(channel => channel.checked)
    ? ''
    : 'Selecione pelo menos um canal de venda.');
}

selling.addEventListener('change', validateChannels);
document.querySelector('#continuar').addEventListener('click', () => {
  if (form.reportValidity()) showStep(2);
});
voltar.addEventListener('click', () => showStep(1));
fechar.addEventListener('click', () => showStep(1));
goals.addEventListener('cancel', event => {
  event.preventDefault();
  if (!enviando) showStep(1);
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (enviando || concluido) return;
  if (!goals.open) {
    showStep(2);
    return;
  }
  const telefone = form.elements.whatsapp.value.replace(/\D/g, '');
  if (!/^\d{10,13}$/.test(telefone) || !form.elements.nome.value.trim()) {
    showStep(1);
    aviso.textContent = 'Confira o nome e o WhatsApp com DDD.';
    return;
  }
  const answers = new FormData(form);
  const dados = Object.fromEntries(
    ['nome', 'empresa', 'email', 'whatsapp', 'site', 'rede_social', 'vende']
      .map(name => [name, form.elements[name].value.trim()])
  );
  const selectedChannels = answers.getAll('canais');
  dados.vende_no_mercado_livre = selectedChannels.includes('Mercado Livre') ? 'Sim' : 'Não';
  const selectedBranch = selling.disabled ? starting : selling;
  const responses = [...selectedBranch.querySelectorAll('.lead-question')].flatMap(question => {
    const field = question.querySelector('input, textarea');
    const title = question.querySelector('legend')?.textContent ?? field.labels[0].textContent;
    const values = answers.getAll(field.name).map(value => value.trim()).filter(Boolean);
    return values.length ? [`${title.trim().replace(/ \*$/, '')} ${values.join(', ')}`] : [];
  });
  dados.objetivo = responses.join('\n');
  idEnvio ??= crypto.randomUUID();
  dados.id_envio = idEnvio;
  dados.origem = 'LP Consultoria gratuita';
  Object.assign(dados, attribution);
  enviando = true;
  enviar.disabled = voltar.disabled = fechar.disabled = true;
  modalStatus.textContent = 'Enviando sua solicitação…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(dados),
      signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) throw new Error('Falha no envio');
    const result = await response.json();
    if (result.success !== true || !Number.isInteger(result.dealId) || result.dealId <= 0) {
      throw new Error('Envio sem confirmação');
    }
    concluido = true;
    form.reset();
    business.hidden = business.disabled = true;
    selling.disabled = starting.disabled = true;
    goals.close();
    step.textContent = 'Concluído';
    document.querySelector('#assessoria .home-progress progress').value = 2;
    aviso.textContent = 'Solicitação recebida! A equipe Vylo vai entrar em contato pelo WhatsApp.';
    aviso.focus();
  } catch {
    modalStatus.textContent = 'Não foi possível confirmar o envio. Tente novamente em instantes.';
  } finally {
    enviando = false;
    enviar.disabled = voltar.disabled = fechar.disabled = concluido;
  }
});

document.querySelector('#privacidade').addEventListener('click', () => {
  document.querySelector('#politica').showModal();
});

document.querySelector('#enviar').addEventListener('click', () => form.requestSubmit());

const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  const updateHeaderOffset = () => {
    document.documentElement.style.setProperty('--site-header-height', `${siteHeader.offsetHeight}px`);
  };
  updateHeaderOffset();
  if ('ResizeObserver' in window) new ResizeObserver(updateHeaderOffset).observe(siteHeader);
}

const menuToggle = document.querySelector('.header-menu-toggle');
const headerMenu = document.querySelector('#header-menu');

function closeHeaderMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
});

document.addEventListener('click', event => {
  if (!siteHeader.contains(event.target) || headerMenu.contains(event.target.closest('a'))) {
    closeHeaderMenu();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeHeaderMenu();
    menuToggle.focus();
  }
});

window.matchMedia('(max-width:780px)').addEventListener('change', closeHeaderMenu);
