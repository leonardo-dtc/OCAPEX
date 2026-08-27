// Music Mentorship clip (Events page).
//
// The video is published with its audio track stripped, not merely muted —
// there is no sound to restore, so it carries no volume control. It still
// needs `muted` in the markup: autoplay policies check the property, not
// whether an audio track exists.
//
// WCAG 2.2.2 requires a pause mechanism for anything that autoplays and runs
// longer than five seconds, so the toggle below is not optional chrome.

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initMentorshipVideo() {
  const video = document.getElementById('mentorshipVideo');
  const toggle = document.getElementById('mentorshipVideoToggle');
  if (!video || !toggle) return;

  const setPaused = (paused) => {
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  };

  // Reduced motion: hold on the poster frame and let the visitor start it.
  if (prefersReducedMotion()) {
    video.removeAttribute('autoplay');
    video.pause();
    setPaused(true);
  }

  toggle.addEventListener('click', () => {
    if (video.paused) video.play(); else video.pause();
  });

  // Drive the button off the media element's own events so it stays honest
  // when playback is stopped by something other than the button — a failed
  // autoplay, or the browser suspending a backgrounded tab.
  video.addEventListener('play', () => setPaused(false));
  video.addEventListener('pause', () => setPaused(true));

  setPaused(video.paused);
}

initMentorshipVideo();
