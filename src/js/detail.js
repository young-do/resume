const setScrollPercent = () => {
  const docElem = document.documentElement;
  const docBody = document.body;
  const scrollTop = docElem.scrollTop || docBody.scrollTop;
  const scrollBottom = (docElem.scrollHeight || docBody.scrollHeight) - window.innerHeight;
  const scrollPercent = `${(scrollTop / scrollBottom) * 100}%`;

  document.querySelectorAll('.progress-bar').forEach((element) => {
    element.style.setProperty('--scrollAmount', scrollPercent);
  });
};

document.addEventListener('scroll', setScrollPercent);
document.addEventListener('click', setScrollPercent);

document.querySelectorAll('.accordion').forEach((accordion) => {
  accordion.addEventListener('click', () => {
    accordion.classList.toggle('active');

    const panel = accordion.nextElementSibling;
    if (accordion.classList.contains('active')) {
      panel?.removeAttribute('hidden');
    } else {
      panel?.setAttribute('hidden', 'until-found');
    }
  });
});

document.querySelectorAll('.panel').forEach((panel) => {
  panel.addEventListener('beforematch', () => {
    panel.previousElementSibling?.classList.add('active');
  });
});
