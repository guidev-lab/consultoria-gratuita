const form = document.querySelector('#lead');
const business = document.querySelector('#negocio');
const goals = document.querySelector('#objetivos');
const step = document.querySelector('#etapa');
const progress = document.querySelector('progress');
const aviso = document.querySelector('#aviso');
const enviar = document.querySelector('#enviar');
const voltar = document.querySelector('#voltar');
const endpoint = 'https://script.google.com/macros/s/AKfycbx0eNTHDfdDY9E5iAmtT6ph4ONPJ8jPdDzxPVmk9VDMvoDYORo20gQVwtKd9v3Qxjtj/exec';
let enviando = false;
let concluido = false;
let idEnvio;

function showStep(number) {
  const isFirstStep = number === 1;
  business.hidden = business.disabled = !isFirstStep;
  goals.hidden = goals.disabled = isFirstStep;
  step.textContent = `Etapa ${number} de 2`;
  progress.value = number;
  (isFirstStep ? business.querySelector('input') : goals.querySelector('legend')).focus();
}

goals.disabled = true;
document.querySelector('#continuar').addEventListener('click', () => {
  if (form.reportValidity()) showStep(2);
});
document.querySelector('#voltar').addEventListener('click', () => showStep(1));
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!business.hidden) {
    showStep(2);
    return;
  }
  if (enviando || concluido) return;
  const telefone = form.elements.whatsapp.value.replace(/\D/g, '');
  if (!/^\d{10,13}$/.test(telefone) || !form.elements.nome.value.trim()) {
    showStep(1);
    aviso.textContent = 'Confira o nome e o WhatsApp com DDD.';
    return;
  }
  const dados = Object.fromEntries(Object.values(form.elements)
    .filter(campo => campo.name)
    .map(campo => [campo.name, campo.value.trim()]));
  idEnvio ??= crypto.randomUUID();
  dados.id_envio = idEnvio;
  dados.origem = 'LP Consultoria gratuita';
  enviando = true;
  enviar.disabled = voltar.disabled = true;
  aviso.textContent = 'Enviando sua solicitação…';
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
    goals.hidden = goals.disabled = true;
    aviso.textContent = 'Solicitação recebida! A equipe Vylo vai entrar em contato pelo WhatsApp.';
  } catch {
    aviso.textContent = 'Não foi possível confirmar o envio. Tente novamente em instantes.';
  } finally {
    enviando = false;
    enviar.disabled = voltar.disabled = concluido;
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
