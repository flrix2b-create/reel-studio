// Demo reel: three rules for a short video people watch.
// Uses the vertical-short helpers from format.js and the midnight-pop brand look.
import { backdrop, beats, fact, hookFrame, payoff, punch } from './format.js';

export default {
  hook(s) {
    s.camera(punch(s, '#first', { zoom: 1.12 }));
    hookFrame(s, 'Your reel loses them in *one second*', {
      icon: 'timer',
      color: 'orange',
      kicker: 'Reel basics',
    });
    fact(s, '*1 sec*', { at: '#first' });
    s.short.flash('#three', { color: '#EA580C', alpha: 0.25 });
    s.short.flash('#keep', { color: '#14B8A6', alpha: 0.18 });
  },

  rule1(s) {
    s.camera(punch(s, '#promise', { zoom: 1.1 }));
    backdrop(s);
    s.short.step(1, 3);
    beats(s, [
      { at: '#rule1', icon: 'message-square', label: 'Say the point', color: 'orange' },
      { at: 'about', icon: 'zap', label: 'Say it fast', color: 'blue' },
      { at: '#promise', icon: 'target', label: 'Lead with the promise', color: 'yellow' },
      { at: 'promise', icon: 'circle-play', label: 'Promise first', color: 'green' },
    ]);
  },

  rule2(s) {
    s.camera(punch(s, '#move', { zoom: 1.1 }));
    s.short.interrupt('#rule2', { flash: false });
    backdrop(s, { glow: '#14B8A6', pattern: 'rays' });
    s.short.step(2, 3);
    beats(s, [
      { at: '#rule2', icon: 'clapperboard', label: 'Change the picture', color: 'teal' },
      { at: '#two', icon: 'refresh-cw', label: 'Every two seconds', color: 'blue' },
      { at: '#move', icon: 'eye', label: 'Keep the eye moving', color: 'purple' },
      { at: 'zoom', icon: 'mouse-pointer-click', label: 'A small zoom counts', color: 'orange' },
      { at: 'moving', icon: 'film', label: 'Keep it moving', color: 'pink' },
    ]);
    fact(s, '*2 sec*', { at: '#two' });
  },

  rule3(s) {
    s.camera(punch(s, '#share', { zoom: 1.1 }));
    backdrop(s, { glow: '#FACC15', pattern: 'grid' });
    s.short.step(3, 3);
    beats(s, [
      { at: '#rule3', icon: 'lightbulb', label: 'Name the payoff', color: 'yellow' },
      { at: '#name', icon: 'target', label: 'The promise', color: 'orange' },
      { at: '#payoff', icon: 'badge-check', label: 'One clear answer', color: 'green' },
      { at: 'remember', icon: 'brain', label: 'Easy to remember', color: 'blue' },
      { at: '#share', icon: 'share-2', label: 'Easy to pass on', color: 'pink' },
    ]);
  },

  close(s) {
    s.camera(s.short.drift());
    payoff(
      s,
      'Make every second count',
      [
        { text: 'Hook in the first second', at: '#close' },
        { text: 'Change the picture every two seconds', at: '#often' },
        { text: 'End with one clear payoff', at: '#end' },
      ],
      { icon: 'sparkles' }
    );
    s.short.flash(5.2, { color: '#EA580C', alpha: 0.16 });
  },
};
