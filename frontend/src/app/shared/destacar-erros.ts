export function destacarErros(form: HTMLElement): void {
  setTimeout(() => {
    form.querySelector<HTMLInputElement>('.field--invalid input')?.focus();
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const el of form.querySelectorAll('.field--invalid .field__control, .field__error, .field--invalid > .field__input')) {
      el.animate(
        parado
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0.1, transform: 'translateX(0)' },
              { opacity: 1, transform: 'translateX(-7px)' },
              { transform: 'translateX(6px)' },
              { transform: 'translateX(-4px)' },
              { opacity: 1, transform: 'translateX(0)' },
            ],
        { duration: 450, easing: 'ease-out' },
      );
    }
  }, 50);
}
