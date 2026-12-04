// Only offer the uninterrupted interval that reaches the live edge.
export function liveWindow(media) {
  const ranges = media.seekable;
  const edge = media.liveEdgeStart;
  if (media.streamType !== 'live' || !ranges?.length || !Number.isFinite(edge)) return null;
  for (let i = ranges.length - 1; i >= 0; i--) {
    const start = ranges.start(i);
    if (start < edge && edge <= ranges.end(i)) return { start, edge };
  }
  return null;
}

// Give this function an empty container beside the player.
export function mountDvr(media, host) {
  const clock = document.createElement('time');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.step = 'any';
  slider.style.width = '100%';
  slider.setAttribute('aria-label', 'Live playback position');
  const live = document.createElement('button');
  live.type = 'button';
  live.textContent = 'Go live';
  const delay = document.createElement('span');
  const bar = document.createElement('div');
  bar.append(clock, ' ', delay, ' ', live, slider);
  host.append(bar);

  function update() {
    const span = liveWindow(media);
    bar.hidden = media.streamType !== 'live';
    clock.textContent = bar.hidden ? '' : (media.wallClockTime?.toLocaleTimeString() ?? '');
    slider.hidden = live.hidden = !span;
    if (!span) {
      delay.textContent = '';
      return;
    }
    slider.min = String(span.start);
    slider.max = String(span.edge);
    slider.value = String(media.currentTime);
    const behind = Math.round(span.edge - slider.valueAsNumber);
    delay.textContent = behind > 0 ? `${behind}s behind live` : 'Live';
    slider.setAttribute('aria-valuetext', delay.textContent);
  }

  function seek(time) {
    // The oldest segment can expire while the user drags the thumb.
    const span = liveWindow(media);
    if (span) media.currentTime = Math.min(span.edge, Math.max(span.start, time));
  }

  slider.oninput = () => seek(slider.valueAsNumber);
  live.onclick = () => seek(Infinity);
  const events = [
    'streamtypechange',
    'timeupdate',
    'progress',
    'durationchange',
    'seeked',
    'emptied',
  ];
  for (const event of events) media.addEventListener(event, update);
  update();
  return () => {
    for (const event of events) media.removeEventListener(event, update);
    bar.remove();
  };
}
