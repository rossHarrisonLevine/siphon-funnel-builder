import assert from 'node:assert/strict';
import test from 'node:test';
import {copy, duplicate, element, elements, firstSectionText, history, locate, migrate, move, nodeCss, row, schema, section} from '../studio/editor-model.mjs';

const previous = {
  id: 'funnel', name: 'Pads maintenance funnel', custom: {retained: true}, revision: 5,
  revisions: [{revision: 5, date: '2026-12-17', snapshot: {old: true}}],
  connections: [{id: 'connection', from: 'landing', to: 'another'}],
  steps: [{id: 'landing', path: '/landing', sections: [
    {id: 'first', type: 'hero', heading: 'Edited headline', body: 'Edited copy', button: 'Read', url: '/pages/about'},
    {id: 'photo', type: 'image', image: 'https://example.com/image.png', custom: 'keep'},
    {id: 'products', type: 'products', products: ['gid://shopify/Product/123']},
    {id: 'benefits', type: 'benefits', items: [{heading: 'Title', body: 'Detail'}]},
    {id: 'faq', type: 'faq', items: [['Question', 'Answer']]},
  ]}, {id: 'another', sections: []}],
};

test('Rev B-05 migration preserves record data and stable identifiers', () => {
  const original = copy(previous);
  const result = migrate(previous);
  assert.deepEqual(previous, original);
  assert.deepEqual(migrate(previous), result);
  assert.deepEqual(migrate(result), result);
  assert.equal(result.schema, schema);
  assert.deepEqual(result.connections, previous.connections);
  assert.deepEqual(result.revisions, previous.revisions);
  assert.deepEqual(result.custom, previous.custom);
  assert.deepEqual(result.steps.map(page => page.id), ['landing', 'another']);
  const contents = key => locate(result.steps[0], key).node.rows[0].columns[0].elements.map(e => e.content);
  assert.deepEqual(contents('first'), [
    {text: 'Edited headline', tag: 'h1'}, {text: 'Edited copy'}, {text: 'Read', url: '/pages/about'},
  ]);
  assert.deepEqual(contents('photo'), [{url: 'https://example.com/image.png', alt: ''}]);
  assert.deepEqual(contents('products')[0].products, ['gid://shopify/Product/123']);
  assert.deepEqual(contents('benefits')[0].items, [['Title', 'Detail']]);
  assert.deepEqual(contents('faq')[0].items, [['Question', 'Answer']]);
  assert.equal(locate(result.steps[0], 'photo').node.legacy.custom, 'keep');
  assert.throws(() => migrate({...result, schema: schema + 1}), /newer version/);
});

test('three-column rows support independent elements and legal moves', () => {
  const page = migrate(previous).steps[1];
  const container = section();
  const columns = row(3);
  container.rows.push(columns);
  page.sections.push(container);
  for (const column of columns.columns) {
    for (const type of ['image', 'heading', 'text', 'button']) column.elements.push(element(type));
  }
  assert.deepEqual(columns.columns.map(column => column.elements.length), [4, 4, 4]);
  const [first, second] = columns.columns;
  const image = first.elements[0];
  assert.ok(move(page, columns.id, container.id, 0));
  assert.equal(container.rows[0].id, columns.id);
  assert.ok(move(page, image.id, first.id, 4));
  assert.equal(first.elements[3].id, image.id);
  assert.ok(move(page, image.id, second.id, 0));
  assert.equal(second.elements[0].id, image.id);
  assert.equal(move(page, image.id, columns.id, 0), false);
  assert.equal(move(page, image.id, second.id, 1), false);
  assert.equal(move(page, image.id, second.id, 99), false);
});

test('history restores exact edit states and duplicates use fresh IDs for every descendant', () => {
  const page = migrate(previous).steps[1];
  const changes = history();
  const doc = {page, selection: page.id};
  const states = [copy(doc)];
  function apply(edit) {
    changes.push(doc);
    edit();
    states.push(copy(doc));
  }
  apply(() => { page.sections.push(section()); doc.selection = page.sections[0].id; });
  apply(() => page.sections[0].rows[0].columns[0].elements.push(element('heading')));
  apply(() => {
    const original = page.sections[0];
    const cloned = duplicate(original);
    assert.notEqual(cloned.id, original.id);
    assert.notEqual(cloned.rows[0].id, original.rows[0].id);
    assert.notEqual(cloned.rows[0].columns[0].id, original.rows[0].columns[0].id);
    assert.notEqual(cloned.rows[0].columns[0].elements[0].id, original.rows[0].columns[0].elements[0].id);
    page.sections.push(cloned);
  });
  apply(() => move(page, page.sections[1].id, page.id, 0));
  apply(() => { page.sections[0].rows[0].columns[0].elements[0].content.text = 'Edited'; });
  apply(() => { page.sections.splice(1, 1); doc.selection = page.id; });
  let current = copy(doc);
  for (let i = states.length - 2; i >= 0; i--) {
    current = changes.undo(current);
    assert.deepEqual(current, states[i]);
  }
  for (let i = 1; i < states.length; i++) {
    current = changes.redo(current);
    assert.deepEqual(current, states[i]);
  }
  current = changes.undo(current);
  changes.push(current);
  assert.equal(changes.canRedo, false);
  for (const type of Object.keys(elements)) assert.equal(element(type).schema, schema);
});

test('section labels follow display order and contain only the first text element', () => {
  const page = migrate(previous).steps[0];
  assert.equal(firstSectionText(page.sections[0]), 'Edited headline');
  assert.equal(firstSectionText(page.sections[1]), '');
  assert.equal(firstSectionText(page.sections[4]), 'Question');
  page.sections[0].rows[0].columns[0].elements.unshift(element('text', {text: '  New\n  lead  '}));
  assert.equal(firstSectionText(page.sections[0]), 'New lead');
});

test('local CSS accepts style declarations and rejects selectors, external resources and arbitrary properties', () => {
  const result = nodeCss('color: #17151e; padding: 12px; position: fixed; p { color: blue }; background-color: url(https://example.com);');
  assert.deepEqual(result.declarations, [['color', '#17151e'], ['padding', '12px']]);
  assert.deepEqual(result.rejected, ['position', 'p { color', 'background-color']);
});
