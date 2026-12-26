import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import FactList from '../../src/components/FactList.astro';

async function render(facts: { label: string; value: string | null }[]): Promise<Document> {
  const container = await AstroContainer.create();
  const html = await container.renderToString(FactList, { props: { facts } });
  return new JSDOM(`<body>${html}</body>`).window.document;
}

describe('FactList', () => {
  it('renders only the facts that have a value', async () => {
    const doc = await render([
      { label: 'Cost', value: null },
      { label: 'Length', value: '45 minutes' },
      { label: 'Areas', value: '' },
      { label: 'Lead time', value: '2 weeks' },
    ]);
    expect([...doc.querySelectorAll('dt')].map((e) => e.textContent)).toEqual(['Length', 'Lead time']);
    expect([...doc.querySelectorAll('dd')].map((e) => e.textContent)).toEqual(['45 minutes', '2 weeks']);
    expect(doc.body.textContent).not.toMatch(/Cost|Areas|null/);
  });

  it('renders nothing when every fact is null', async () => {
    const doc = await render([{ label: 'Cost', value: null }, { label: 'Length', value: null }]);
    expect(doc.querySelector('dl')).toBeNull();
    expect(doc.body.textContent?.trim()).toBe('');
  });
});
