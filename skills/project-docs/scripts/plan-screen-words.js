'use strict';

const words = {
  en: {
    welcome: 'Where I am', whole: 'The whole project', inside: name => `Inside ${name}`, documents: 'Documents', build: 'Build', delivery: 'Delivery',
    unreadable: 'State not readable', waiting: 'Waiting for you', now: 'Now', next: 'After it',
    needs: 'Needs', opens: 'Unblocks', nothing: 'Nothing', unknown: 'Needs not written',
    noLinks: 'The links between steps are not written in this plan yet.', sheet: 'Sheets',
    where: 'Where', state: ['Checked', 'Waiting for your check', 'Not started', 'Blocked', 'Agent working'],
    since: 'Since', updated: 'updated', stale: 'No update since', count: (a, b) => `${a} of ${b} checked`,
    choose: 'Choose a part', more: 'Open the full plan', wireframe: 'See the wireframe',
    approvedCount: (a, b) => `${a} of ${b} approved`,
    position: (work, step, part) => `${work ? 'The agent is working on' : 'You are at'} ${step}, in ${part}.`,
    overview: (part, area, step, state) => `We are in ${part}${area ? `, working on the ${area}` : ''}. ${step} ${{
      work: 'is in progress.', check: 'is built and waiting for you.',
      todo: 'has not started.', blocked: 'is blocked.',
    }[state]}`,
    number: (n, total) => `Step ${n} of ${total}`,
    at: (n, total) => `step ${n} of ${total}`,
    checkStep: n => `Check step ${n}`, blocks: nums => `blocks ${nums.length > 1 ? 'steps' : 'step'} ${nums.join(', ')}`,
    range: (a, b) => a === b ? `Step ${a}` : `Steps ${a} to ${b}`, hereSuffix: ', you are here',
    canStart: 'Can start next', first: 'First one here', last: 'Last one checked here', step: n => `step ${n}`,
    full: 'Open its full record', check: 'How to check it', noAfter: 'Nothing waits for this step.',
    nextInPlan: 'Next in the plan', back: 'Back to the map', requirement: 'Requirement', blockedBy: 'Blocked by',
    built: 'What was built', result: 'Test result', changes: 'Changes and why', noResult: 'No result yet.',
    noChanges: 'None recorded.', noBefore: 'No earlier step.', noLater: 'No later step.',
    passed: date => `Passed. You checked it on ${date}.`,
    allBlocked: n => `${n} steps, all stopped for now.`,
    partSummary: (step, state) => `Step ${step} of the plan: ${state}.`,
    stepCount: n => n === 1 ? '1 step.' : `${n} steps.`,
    allChecked: 'All steps are checked.',
    checkedBy: 'Checked by you,', question: '?', approve: 'Approve these documents:',
    readCheck: 'Read all of it in its record',
    docsSummary: (yes, no, unknown) => [yes && `Approved: ${yes}.`, no && `Still in draft: ${no}.`,
      unknown && `State not readable: ${unknown}.`].filter(Boolean).join(' '),
    openCheck: 'Open it and say if it is right.', stopped: choice => `Stopped: ${choice}`,
  },

};

const stateIndex = ['done', 'check', 'todo', 'blocked', 'work'];
const stateName = (w, key) => w.state[stateIndex.indexOf(key)];

module.exports = { words, stateName };
