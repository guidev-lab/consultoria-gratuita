const form = document.querySelector('#lead');
const business = document.querySelector('#negocio');
const goals = document.querySelector('#objetivos');
const step = document.querySelector('#etapa');
const progress = document.querySelector('progress');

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
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!business.hidden) {
    showStep(2);
    return;
  }
  document.querySelector('#aviso').textContent = 'Você concluiu a prévia. Nenhum dado foi enviado.';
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
