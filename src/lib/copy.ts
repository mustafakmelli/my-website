/** Copies text and says so on the button for two seconds. */
export const copyText = async (text: string, button: HTMLButtonElement) => {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Copy failed';
  }
  setTimeout(() => (button.textContent = 'Copy'), 2000);
};
