import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'preview', 'dist');
const shotDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(shotDir, { recursive: true });

const translations = JSON.parse(fs.readFileSync(path.join(root, 'locales', 'en.default.json'), 'utf8'));
const baseCss = fs.readFileSync(path.join(root, 'assets', 'base.css'), 'utf8');

function escapeAttr(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function namedArgs(args) {
  const opts = {};
  const positional = [];
  for (const arg of args) {
    if (Array.isArray(arg) && arg.length === 2 && typeof arg[0] === 'string') opts[arg[0]] = arg[1];
    else positional.push(arg);
  }
  return { opts, positional };
}

function color(hex) {
  const raw = hex.replace('#', '');
  return {
    red: Number.parseInt(raw.slice(0, 2), 16),
    green: Number.parseInt(raw.slice(2, 4), 16),
    blue: Number.parseInt(raw.slice(4, 6), 16),
    toString() {
      return hex;
    }
  };
}

function svg(body) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800"><rect width="800" height="800" fill="#efe8dc"/>${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

const illustrations = {
  pour: svg(`
    <ellipse cx="400" cy="640" rx="170" ry="22" fill="#e4d9c8"/>
    <path d="M300 230h200l-36 300H336z" fill="#f7f4ef" stroke="#234239" stroke-width="10"/>
    <path d="M332 250h136l-22 150H354z" fill="#c4a882"/>
    <rect x="286" y="198" width="228" height="36" rx="8" fill="#234239"/>
    <circle cx="400" cy="560" r="16" fill="#234239"/>
  `),
  pourTop: svg(`
    <ellipse cx="400" cy="640" rx="150" ry="18" fill="#e4d9c8"/>
    <circle cx="400" cy="360" r="180" fill="#f7f4ef" stroke="#234239" stroke-width="10"/>
    <circle cx="400" cy="360" r="70" fill="#c4a882"/>
    <circle cx="400" cy="360" r="18" fill="#234239"/>
  `),
  towel: svg(`
    <ellipse cx="400" cy="660" rx="180" ry="18" fill="#e4d9c8"/>
    <rect x="230" y="160" width="340" height="460" rx="12" fill="#f7f4ef" stroke="#234239" stroke-width="10"/>
    <rect x="268" y="210" width="264" height="360" fill="#d7e3da"/>
    <path d="M268 250h264M268 310h264M268 370h264" stroke="#234239" stroke-width="4"/>
  `),
  mug: svg(`
    <ellipse cx="390" cy="640" rx="150" ry="18" fill="#e4d9c8"/>
    <rect x="250" y="210" width="250" height="320" rx="24" fill="#f7f4ef" stroke="#234239" stroke-width="10"/>
    <path d="M500 280h36a90 90 0 0 1 0 170h-36" fill="none" stroke="#234239" stroke-width="10"/>
    <rect x="250" y="300" width="250" height="42" fill="#c4a882"/>
  `),
  throw: svg(`
    <ellipse cx="400" cy="650" rx="200" ry="20" fill="#e4d9c8"/>
    <path d="M170 220h460l-30 360H210z" fill="#234239"/>
    <path d="M210 260h380l-22 280H236z" fill="#1f3d34"/>
    <path d="M210 500c40 20 80-10 120 16s80-8 120 18 90 0 140-20" fill="none" stroke="#c4a882" stroke-width="8"/>
  `)
};

function picture(id, alt, src) {
  return { id, alt, src, width: 800, height: 800, aspect_ratio: 1 };
}

const images = {
  pour: picture(11, 'Stoneware pour-over in sand glaze', illustrations.pour),
  pourTop: picture(12, 'Top of the stoneware pour-over', illustrations.pourTop),
  towel: picture(13, 'Folded linen tea towel', illustrations.towel),
  mug: picture(14, 'Ceramic mug with a sand band', illustrations.mug),
  throw: picture(15, 'Folded wool throw', illustrations.throw)
};

function makeVariant(spec) {
  return {
    id: spec.id,
    title: spec.title,
    options: spec.options,
    price: spec.price,
    compare_at_price: spec.compare ?? null,
    available: spec.available !== false,
    inventory_quantity: spec.qty ?? 20,
    inventory_management: spec.managed === false ? null : 'shopify',
    featured_media: spec.mediaId ? { id: spec.mediaId } : null,
    featured_image: spec.image || null
  };
}

function makeProduct(spec) {
  const variants = spec.variants.map(makeVariant);
  const selected = variants.find((variant) => variant.available) || variants[0];
  const optionDefs = spec.options || [];
  const options = optionDefs.map((option, index) => {
    const values = [];
    for (const variant of variants) {
      const name = variant.options[index];
      if (values.some((value) => value.name === name)) continue;
      const related = variants.filter((item) => item.options[index] === name);
      values.push({
        id: option.idBase + values.length + 1,
        name,
        selected: name === selected.options[index],
        available: related.some((item) => item.available),
        variant: related.find((item) => item.options.every((part, partIndex) => partIndex === index || part === selected.options[partIndex])) || related[0]
      });
    }
    return {
      name: option.name,
      position: index + 1,
      selected_value: selected.options[index],
      values
    };
  });
  return {
    id: spec.id,
    title: spec.title,
    vendor: spec.vendor || 'Field & Kiln',
    handle: spec.handle,
    description: spec.description || '',
    url: `/products/${spec.handle}`,
    price: selected.price,
    compare_at_price: selected.compare_at_price,
    featured_image: spec.images[0] || null,
    images: spec.images,
    variants,
    options_with_values: options,
    has_only_default_variant: optionDefs.length === 0,
    selected_or_first_available_variant: selected
  };
}

const pourOver = makeProduct({
  id: 1001,
  title: 'Stoneware pour-over',
  handle: 'stoneware-pour-over',
  description: '<p>A heavy cone that keeps the brew hot and the counter quiet. Sand glaze, made in small batches.</p>',
  images: [images.pour, images.pourTop],
  options: [{ name: 'Glaze', idBase: 500 }],
  variants: [
    { id: 2001, title: 'Sand', options: ['Sand'], price: 4800, compare: 5800, qty: 4, mediaId: 11, image: images.pour },
    { id: 2002, title: 'Moss', options: ['Moss'], price: 4800, qty: 12, mediaId: 11, image: images.pour },
    { id: 2003, title: 'Ink', options: ['Ink'], price: 4800, qty: 0, available: false, mediaId: 11, image: images.pour }
  ]
});

const towel = makeProduct({
  id: 1002,
  title: 'Linen tea towel',
  handle: 'linen-tea-towel',
  description: '<p>Washed linen, hemmed by hand. Gets softer every wash.</p>',
  images: [images.towel],
  variants: [{ id: 2004, title: 'Default Title', options: ['Default Title'], price: 2200, image: images.towel }]
});

const mug = makeProduct({
  id: 1003,
  title: 'Ceramic mug',
  handle: 'ceramic-mug',
  description: '<p>A wide mug with a sand band. Holds a generous pour.</p>',
  images: [images.mug],
  variants: [{ id: 2005, title: 'Default Title', options: ['Default Title'], price: 3200, image: images.mug }]
});

const throwBlanket = makeProduct({
  id: 1004,
  title: 'Wool throw',
  handle: 'wool-throw',
  description: '<p>A dense wool throw in deep green, finished with a sand stitch.</p>',
  images: [images.throw],
  variants: [{ id: 2006, title: 'Default Title', options: ['Default Title'], price: 12800, image: images.throw }]
});

function lineItem(product, qty = 1) {
  const variant = product.selected_or_first_available_variant;
  return {
    key: String(variant.id),
    quantity: qty,
    final_line_price: variant.price * qty,
    url: product.url,
    title: product.title,
    product: {
      title: product.title,
      has_only_default_variant: product.has_only_default_variant
    },
    variant: { title: variant.title },
    image: product.featured_image
  };
}

const cart = {
  item_count: 2,
  total_price: 7000,
  currency: { iso_code: 'USD' },
  items: [lineItem(pourOver), lineItem(towel)]
};

const routes = {
  root_url: '/',
  cart_url: '/cart',
  cart_add_url: '/cart/add',
  all_products_collection_url: '/collections/all'
};

const settings = {
  page_width: 1120,
  type_header_font: {
    family: 'Libre Baskerville',
    fallback_families: 'Georgia, serif',
    style: 'normal',
    weight: 400
  },
  type_body_font: {
    family: 'Assistant',
    fallback_families: 'sans-serif',
    style: 'normal',
    weight: 400
  },
  color_schemes: [
    scheme('scheme-1', '#F6F3EE', '#1C1915', '#1F3D34', '#FFFFFF', '#1C1915'),
    scheme('scheme-2', '#1C1915', '#F6F3EE', '#F6F3EE', '#1C1915', '#F6F3EE'),
    scheme('scheme-3', '#E7EFE9', '#1C1915', '#1F3D34', '#FFFFFF', '#1C1915')
  ]
};

function scheme(id, background, text, button, buttonLabel, secondary) {
  return {
    id,
    settings: {
      background: color(background),
      background_gradient: '',
      text: color(text),
      button: color(button),
      button_label: color(buttonLabel),
      secondary_button_label: color(secondary),
      shadow: color('#1C1915')
    }
  };
}

function lookup(key) {
  return String(key).split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), translations);
}

function createRenderer(pageType) {
  const imageMap = new Map(Object.values(images).map((image) => [String(image.id), image]));
  const assets = { css: [], js: [] };
  const seen = new Set();

  function strip(filename, text) {
    const collect = !seen.has(filename);
    seen.add(filename);
    text = text.replace(/\{%-?\s*doc\s*-?%\}[\s\S]*?\{%-?\s*enddoc\s*-?%\}/g, '');
    text = text.replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g, '');
    text = text.replace(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/g, (_, css) => {
      if (collect) assets.css.push(css);
      return '';
    });
    text = text.replace(/\{%-?\s*javascript\s*-?%\}([\s\S]*?)\{%-?\s*endjavascript\s*-?%\}/g, (_, js) => {
      if (collect) assets.js.push(js);
      return '';
    });
    text = text.replace(/\{%-?\s*style\s*-?%\}/g, '<style>');
    text = text.replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');
    text = text.replace(/\{%-?\s*form\b([\s\S]*?)-?%\}/g, (_, inner) => openForm(inner));
    text = text.replace(/\{%-?\s*endform\s*-?%\}/g, '</form>');
    return text;
  }

  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cro-preview-'));
  for (const file of fs.readdirSync(path.join(root, 'snippets'))) {
    const raw = fs.readFileSync(path.join(root, 'snippets', file), 'utf8');
    fs.writeFileSync(path.join(temp, file), strip(file, raw));
  }

  const engine = new Liquid({
    root: temp,
    extname: '.liquid',
    globals: {
      cart,
      routes,
      settings,
      shop: { name: 'Field & Kiln', currency: 'USD' },
      request: { locale: { iso_code: 'en' }, page_type: pageType }
    }
  });
  engine.registerFilter('image_url', (image) => {
    if (!image || typeof image === 'string') return image || '';
    imageMap.set(String(image.id), image);
    return image.src || '';
  });
  engine.registerFilter('image_tag', (url, ...args) => {
    const { opts } = namedArgs(args);
    if (!url) return '';
    const alt = opts.alt != null ? opts.alt : '';
    const width = opts.width || 800;
    const height = opts.height || width;
    const loading = opts.loading || 'lazy';
    const classAttr = opts.class ? ` class="${escapeAttr(opts.class)}"` : '';
    const priority = opts.fetchpriority && opts.fetchpriority !== 'auto' ? ` fetchpriority="${escapeAttr(opts.fetchpriority)}"` : '';
    const widths = String(opts.widths || width).split(',').map((item) => item.trim()).filter(Boolean);
    const srcset = widths.map((item) => `${url} ${item}w`).join(', ');
    const sizes = opts.sizes ? ` sizes="${escapeAttr(opts.sizes)}"` : '';
    const extra = Object.entries(opts)
      .filter(([key]) => !['alt', 'width', 'height', 'loading', 'class', 'fetchpriority', 'widths', 'sizes', 'srcset'].includes(key))
      .map(([key, value]) => (value === true ? ` ${key}` : value === false || value == null ? '' : ` ${key}="${escapeAttr(value)}"`))
      .join('');
    return `<img src="${escapeAttr(url)}" srcset="${escapeAttr(srcset)}" alt="${escapeAttr(alt)}" width="${width}" height="${height}" loading="${loading}"${priority}${classAttr}${sizes}${extra}>`;
  });
  engine.registerFilter('placeholder_svg_tag', (name, className) => {
    const cls = typeof className === 'string' ? className : '';
    return `<svg class="${escapeAttr(cls)}" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${escapeAttr(name)}"><rect width="120" height="120" fill="#efe8dc"/><path d="M28 82l22-26 14 16 12-14 22 24H28z" fill="#c4a882"/><circle cx="78" cy="40" r="8" fill="#234239"/></svg>`;
  });
  engine.registerFilter('money', (cents) => {
    const amount = Number(cents);
    if (!Number.isFinite(amount)) return '';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 100);
  });
  engine.registerFilter('t', (key, ...args) => {
    const { opts } = namedArgs(args);
    let node = lookup(key);
    if (node && typeof node === 'object') {
      const count = Number(opts.count ?? 0);
      node = count === 1 ? node.one || node.other : node.other || node.one;
    }
    if (typeof node !== 'string') return String(key);
    return node.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, name) => (opts[name] != null ? String(opts[name]) : ''));
  });
  engine.registerFilter('default_errors', () => '');
  engine.registerFilter('font_face', () => '');
  engine.registerFilter('font_modify', (font) => font);
  engine.registerFilter('asset_url', (file) => file);
  engine.registerFilter('stylesheet_tag', (file) => `<link rel="stylesheet" href="${escapeAttr(file)}">`);

  async function renderSection(name, section, extra) {
    const filename = path.join(root, 'sections', `${name}.liquid`);
    const source = strip(filename, fs.readFileSync(filename, 'utf8'));
    return engine.parseAndRender(source, {
      section,
      settings,
      cart,
      routes,
      shop: { name: 'Field & Kiln', currency: 'USD' },
      request: { locale: { iso_code: 'en' }, page_type: extra.pageType },
      ...extra
    });
  }

  return { engine, assets, renderSection };
}

function openForm(inner) {
  const type = (inner.match(/'([^']+)'/) || [])[1] || 'product';
  const cls = (inner.match(/class:\s*'([^']*)'/) || [])[1];
  const id = (inner.match(/id:\s*([^,\s]+)/) || [])[1];
  const action = type === 'cart' ? '{{ routes.cart_url }}' : '{{ routes.cart_add_url }}';
  const idAttr = id ? ` id="{{ ${id} }}"` : '';
  const classAttr = cls ? ` class="${cls}"` : '';
  const novalidate = inner.includes('novalidate') ? ' novalidate' : '';
  return `<form method="post" action="${action}" accept-charset="UTF-8"${idAttr}${classAttr}${novalidate}>`;
}

function section(id, index, settings, blocks = []) {
  return {
    id,
    index,
    location: 'template',
    settings,
    blocks: blocks.map((block, blockIndex) => ({
      id: `${id}-${blockIndex}`,
      type: block.type,
      settings: block.settings || {},
      shopify_attributes: ''
    }))
  };
}

const faqBlocks = [
  { type: 'question', settings: { heading: 'When will my order ship?', answer: '<p>Orders leave the studio within two business days. You get a tracking note when the parcel is on the way.</p>' } },
  { type: 'question', settings: { heading: 'What is your return policy?', answer: '<p>Unopened items can come back within 30 days. Write to us first so we can send a return label.</p>' } },
  { type: 'question', settings: { heading: 'Do you ship internationally?', answer: '<p>Yes. Shipping cost and delivery time show at checkout for your country.</p>' } },
  { type: 'question', settings: { heading: 'How do I care for stoneware?', answer: '<p>It is dishwasher safe. Avoid sudden temperature changes, and let it cool before washing.</p>' } }
];

async function buildPages() {
  const pages = [];

  async function compose(name, title, pageType, mains) {
    const { engine, assets, renderSection } = createRenderer(pageType);
    const themeStyle = await engine.renderFile('theme-styles', { settings });
    const header = await renderSection('header', section('header', 0, { color_scheme: 'scheme-1' }), { pageType, template: { name: pageType } });
    const drawerBar = await renderSection('shipping-progress', section('header-shipping', 0, {
      threshold: 75,
      inject_into_drawer: true,
      color_scheme: 'scheme-1',
      padding_top: 0,
      padding_bottom: 0
    }), { pageType });
    const footer = await renderSection('footer', section('footer', 0, { color_scheme: 'scheme-1' }), { pageType });
    let main = '';
    for (const part of mains) {
      main += await renderSection(part.name, part.section, { pageType, product: part.product, template: { name: pageType } });
    }
    const html = `<!doctype html>
<html lang="en" data-preview="true">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>${baseCss}</style>
  ${themeStyle}
  <style>
    :root {
      --font-heading-family: "Liberation Serif", Georgia, serif;
      --font-body-family: Inter, "Liberation Sans", sans-serif;
      --font-heading-weight: 500;
      --font-body-weight: 400;
    }
  </style>
  <style>${assets.css.join('\n')}</style>
</head>
<body class="color-scheme-1">
  <a class="skip-link" href="#MainContent">Skip to content</a>
  ${header}
  ${drawerBar}
  <main id="MainContent" tabindex="-1">${main}</main>
  ${footer}
  <script>${assets.js.join('\n')}</script>
</body>
</html>`;
    const file = path.join(outDir, `${name}.html`);
    fs.writeFileSync(file, html);
    pages.push({ name, title, file });
  }

  await compose('product', 'Stoneware pour-over', 'product', [
    {
      name: 'cro-product',
      product: pourOver,
      section: section('product-main', 1, {
        show_vendor: true,
        show_description: true,
        sticky_add: true,
        low_stock_threshold: 8,
        color_scheme: 'scheme-1',
        padding_top: 28,
        padding_bottom: 28
      }, [
        { type: 'trust', settings: { icon: 'truck', text: 'Free shipping over $75' } },
        { type: 'trust', settings: { icon: 'returns', text: '30-day returns' } },
        { type: 'trust', settings: { icon: 'shield', text: 'Secure checkout' } },
        { type: 'note', settings: { heading: 'Shipping', text: 'Leaves the studio within 2 business days.' } },
        { type: 'note', settings: { heading: 'Returns', text: 'Unopened items can come back within 30 days.' } }
      ])
    },
    {
      name: 'bundle-builder',
      product: pourOver,
      section: section('bundle', 2, {
        heading: 'Often bought together',
        intro: 'Add the pieces that usually leave together. Each one is charged at its current price.',
        note: 'Everything is added at its current price.',
        color_scheme: 'scheme-3',
        padding_top: 48,
        padding_bottom: 48
      }, [
        { type: 'companion', settings: { product: towel, heading: '' } },
        { type: 'companion', settings: { product: mug, heading: '' } }
      ])
    },
    {
      name: 'faq-accordion',
      section: section('product-faq', 3, {
        heading: 'Questions',
        intro: '',
        open_first: false,
        one_at_a_time: false,
        color_scheme: 'scheme-1',
        padding_top: 36,
        padding_bottom: 64
      }, faqBlocks.slice(0, 2))
    }
  ]);

  await compose('home', 'Field & Kiln', 'index', [
    {
      name: 'testimonials',
      section: section('testimonials', 1, {
        heading: 'From people who bought it',
        show_average: true,
        color_scheme: 'scheme-2',
        padding_top: 56,
        padding_bottom: 56
      }, [
        { type: 'quote', settings: { quote: 'The pour-over finally made slow mornings feel worth it.', author: 'Amelia R.', detail: 'Bought the stoneware pour-over', rating: 5 } },
        { type: 'quote', settings: { quote: 'I bought the towel as a spare and now it is the one I reach for.', author: 'Jonah P.', detail: 'Bought the linen tea towel', rating: 5 } },
        { type: 'quote', settings: { quote: 'The throw is heavy in a good way. It looks right on the sofa.', author: 'Priya S.', detail: 'Bought the wool throw', rating: 4 } }
      ])
    },
    {
      name: 'product-comparison',
      section: section('comparison', 2, {
        heading: 'Compare the edit',
        intro: 'Same studio, three different jobs. Pick the one that fits.',
        color_scheme: 'scheme-1',
        padding_top: 56,
        padding_bottom: 56
      }, [
        { type: 'product', settings: { product: pourOver, heading: 'Stoneware pour-over', badge: 'Best seller', highlight: true, button_label: 'View' } },
        { type: 'product', settings: { product: towel, heading: 'Linen tea towel', button_label: 'View' } },
        { type: 'product', settings: { product: throwBlanket, heading: 'Wool throw', badge: 'Gift', button_label: 'View' } },
        { type: 'feature', settings: { heading: 'Material', c1: 'Stoneware', c2: 'Linen', c3: 'Wool' } },
        { type: 'feature', settings: { heading: 'Made to order', c1: 'Yes', c2: 'No', c3: 'No' } },
        { type: 'feature', settings: { heading: 'Ships in', c1: '3 days', c2: '1 day', c3: '2 days' } },
        { type: 'feature', settings: { heading: 'Gift wrap', c1: 'Yes', c2: 'Yes', c3: 'Yes' } }
      ])
    },
    {
      name: 'faq-accordion',
      section: section('home-faq', 3, {
        heading: 'Questions',
        intro: '',
        open_first: true,
        one_at_a_time: false,
        color_scheme: 'scheme-3',
        padding_top: 56,
        padding_bottom: 64
      }, faqBlocks)
    }
  ]);

  await compose('cart', 'Cart', 'cart', [
    {
      name: 'shipping-progress',
      section: section('cart-shipping', 1, {
        threshold: 75,
        inject_into_drawer: false,
        color_scheme: 'scheme-1',
        padding_top: 28,
        padding_bottom: 0
      })
    },
    {
      name: 'main-cart',
      section: section('cart-main', 2, {
        color_scheme: 'scheme-1',
        padding_top: 12,
        padding_bottom: 48
      })
    }
  ]);

  return pages;
}

async function shoot(pages) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none']
  });
  const jobs = [
    ['product', 'product-desktop.png', 1440, 900, false],
    ['product', 'product-mobile.png', 390, 844, false],
    ['home', 'home-desktop.png', 1440, 900, false],
    ['home', 'home-mobile.png', 390, 844, false],
    ['cart', 'cart-desktop.png', 1440, 900, false],
    ['cart', 'cart-mobile.png', 390, 844, false],
    ['cart', 'cart-drawer-desktop.png', 1440, 900, true],
    ['cart', 'cart-drawer-mobile.png', 390, 844, true]
  ];
  try {
    for (const [name, file, width, height, openDrawer] of jobs) {
      const page = pages.find((item) => item.name === name);
      const tab = await browser.newPage();
      await tab.setViewport({ width, height, deviceScaleFactor: 1 });
      await tab.goto(`file://${page.file}`, { waitUntil: 'load' });
      await tab.evaluate(() => document.fonts.ready);
      if (openDrawer) {
        await tab.evaluate(() => {
          const drawer = document.querySelector('cart-drawer');
          if (drawer && typeof drawer.open === 'function') drawer.open();
        });
        await tab.waitForSelector('cart-drawer.is-open .drawer__inner .ship');
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
      await tab.screenshot({
        path: path.join(shotDir, file),
        fullPage: !openDrawer
      });
      await tab.close();
      console.log(file);
    }
  } finally {
    await browser.close();
  }
}

const pages = await buildPages();
await shoot(pages);
console.log('Rendered', pages.map((page) => page.file).join(', '));
