/** Reads Greek aloud with the device's Greek voice. Resolves to a problem to show, or null once it starts. */
export function speakGreek(text: string, onError: (message: string) => void): string | null {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    return "Speech playback isn't available in this browser. Try another mode.";
  }
  const voice = speechSynthesis.getVoices().find((v) => /^el([-_]|$)/i.test(v.lang));
  if (!voice) return 'No Greek voice was found. Enable a Greek voice on your device, then try again.';
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'el-GR';
  utterance.voice = voice;
  utterance.rate = 0.9;
  utterance.onerror = (e) => {
    if (e.error !== 'canceled' && e.error !== 'interrupted') onError("Audio couldn't be played. Check your device's speech and sound settings.");
  };
  speechSynthesis.speak(utterance);
  return null;
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
