// Boot: fit the 1280x800 stage to the window, paint the table, wire the modules together,
// then open the title screen (or a screenshot scene when the URL asks for one).

import { paintFelt } from './ui/feltPainter.js';
import { createTableView } from './ui/tableView.js';
import { createLedgerPanel } from './ui/ledgerPanel.js';
import { createCardMotion } from './ui/cardMotion.js';
import { createFlourish } from './ui/flourish.js';
import { showTitle, showResult, hideScreens } from './ui/screens.js';
import { createFlow } from './game/flow.js';
import { bindKeyboard } from './game/input.js';
import { loadProgress, unlockedUpTo } from './game/progress.js';
import { runScene } from './shots/scenes.js';
import { sfx } from './audio/sfx.js';

const stage = document.getElementById('stage');
const screensRoot = document.getElementById('screens');

function fitStage() {
  const k = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${k})`;
}
addEventListener('resize', fitStage);
fitStage();

paintFelt(document.getElementById('felt'));
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let progress = loadProgress();
let mode = 'title';
let resultScreen = null;

let flow = null;
const table = createTableView(document.getElementById('table'), {
  onLaneClick: (lane) => flow.chooseLane(lane),
  onLaneHover: (lane) => flow.hoverLane(lane),
  onLedger: () => ledger.toggle(),
});
const ledger = createLedgerPanel(document.getElementById('table'));
const cards = createCardMotion(document.getElementById('cards'), {
  onCardClick: (id) => flow.selectCard(id),
  onCardHover: (id) => flow.hover(id),
  onLand: (z) => { if (z.zone === 'lane' || z.zone === 'hand') sfx.snap(); },
});
const flourish = createFlourish(document.getElementById('flourish'));

function openTitle(prog = progress) {
  mode = 'title';
  ledger.close();
  stage.classList.add('at-title');
  showTitle(screensRoot, { progress: prog, onPick: (id) => begin(id) });
}

function begin(rivalId) {
  mode = 'match';
  stage.classList.remove('at-title');
  flow.startMatch(rivalId);
}

flow = createFlow({
  stage, table, ledger, cards, flourish, progress,
  screens: {
    hide: () => hideScreens(screensRoot),
    result: (opts) => {
      mode = 'result';
      const { m } = opts;
      resultScreen = showResult(screensRoot, {
        ...opts,
        onNext: () => begin(Math.min(11, m.rivalId + 1)),
        onRetry: () => begin(m.rivalId),
      });
    },
  },
  onShowTitle: () => openTitle(),
});

bindKeyboard({
  pickCard: (i) => {
    if (mode === 'match') flow.selectByIndex(i);
    else if (mode === 'result') resultScreen?.claim(i);
  },
  pickLane: (lane) => mode === 'match' && flow.chooseLane(lane),
  hint: () => mode === 'match' && flow.hint(),
  ledger: () => mode !== 'title' && ledger.toggle(),
  confirm: () => {
    if (mode === 'title') begin(unlockedUpTo(progress));
    else if (mode === 'result') {
      const m = flow.match;
      if (resultScreen?.hasNext) resultScreen.next();
      else { resultScreen?.claim(0); begin(m.rivalId); }
    }
  },
  retry: () => { if (mode === 'result') { resultScreen?.claim(0); begin(flow.match.rivalId); } },
  back: () => { if (mode !== 'title') flow.quit(); },
});

if (shot) {
  stage.classList.add('no-motion');
  cards.setMotion(false);
  runScene(shot, Number(params.get('seed') ?? 1), flow, (fake) => openTitle(fake));
} else {
  openTitle();
}
