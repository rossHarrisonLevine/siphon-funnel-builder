import test from 'node:test';
import assert from 'node:assert/strict';
import {copy, element, migrate, section} from '../studio/editor-model.mjs';
import {brandDefault, effectiveBrand, hydrateBlocks, instantiate, migrateBrand, propagateBlocks,
  safeImage, sourceTree, workspaceBytes, workspaceDefault} from '../studio/workspace.mjs';

test('preserves existing brand choices while inheriting workspace updates for other tokens', () => {
  const workspace = workspaceDefault();
  const funnel = {brand: {accent: '#FFC148', paper: '#EEE9E4', headingFont: 'LCT IptEx'}};
  migrateBrand(funnel);
  assert.deepEqual(funnel.brandOverrides, {accent: '#FFC148'});
  workspace.brand.paper = '#ffffff';
  workspace.brand.accent = '#aa0000';
  assert.equal(effectiveBrand(workspace, funnel).paper, '#ffffff');
  assert.equal(effectiveBrand(workspace, funnel).accent, '#FFC148');
  delete funnel.brandOverrides.accent;
  assert.equal(effectiveBrand(workspace, funnel).accent, '#aa0000');
  assert.equal(brandDefault.accent, '#f42b52');
});

test('one Universal Footer edit syncs three linked pages and leaves independent copies and node IDs intact', () => {
  const workspace = workspaceDefault();
  const footer = section();
  footer.rows[0].columns[0].elements.push(element('footer', {text: 'Original footer'}));
  const tree = sourceTree(footer);
  const block = {id: 'footer', name: 'Universal Footer', universal: true, tree};
  workspace.blocks.push(block);
  const funnel = migrate({id: 'funnel', steps: ['guide','sale','upsell'].map(id => ({
    id, sections: [instantiate(tree, block.id)],
  }))});
  funnel.steps[0].sections.push(instantiate(tree));
  const footerNode = (page, sectionIndex = 0) => page.sections[sectionIndex].rows[0].columns[0].elements[0];
  const ids = funnel.steps.map(page => footerNode(page).id);
  assert.equal(new Set(ids).size, 3);
  const before = copy(funnel);
  footerNode(funnel.steps[1]).content.text = 'Updated footer';
  propagateBlocks(funnel, workspace, before);
  assert.deepEqual(funnel.steps.map(page => footerNode(page).content.text), Array(3).fill('Updated footer'));
  assert.deepEqual(funnel.steps.map(page => footerNode(page).id), ids);
  assert.equal(footerNode(funnel.steps[0], 1).content.text, 'Original footer');
  hydrateBlocks(before, workspace);
  assert.equal(footerNode(before.steps[2]).content.text, 'Updated footer');
  assert.deepEqual(before.steps.map(page => footerNode(page).id), ids);
});

test('restricts library URLs to standard image transport and measures serialized storage', () => {
  assert.ok(safeImage('https://cdn.shopify.com/photo.png'));
  assert.ok(safeImage('data:image/webp;base64,YWJj'));
  assert.ok(!safeImage('data:image/svg+xml;base64,AAA='));
  assert.ok(!safeImage('javascript:alert(1)'));
  assert.equal(workspaceBytes({name: 'é'}), 13);
});
