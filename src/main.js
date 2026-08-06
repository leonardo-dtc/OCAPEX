import './style.css';
import { renderHeader, renderFooter, initHeaderBehavior } from './layout.js';
import { initReveal, initCounters } from './reveal.js';

renderHeader();
renderFooter();
initHeaderBehavior();
initReveal();
initCounters();
