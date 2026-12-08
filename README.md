# Shopify CRO sections

A small Online Store 2.0 theme with six sections that help a product page convert. You can upload the whole theme, or copy the section files into a Dawn theme you already have.

Built by [Evodie Mwepu](https://evodie-shopify-studio.evodie.chatgpt.site). There is no client work in this repo.

Live demo: add your store URL here.

## Why Dawn

These sections follow Dawn. Dawn is still the theme most stores are built from, and it has three things this pack hooks into: color schemes, the product form, and a cart drawer with a stable set of class names (`cart-drawer`, `.drawer__inner`, `.drawer__header`).

Horizon is Shopify's newer free theme, and it is a better starting point if you are designing a whole new theme from scratch. It is a worse home for a pack you drop into a store that already exists. A section written for Horizon's markup would not land cleanly in Dawn.

## The sections

**CRO product** (`sections/cro-product.liquid`). The product page is where the sale is won or lost. This section keeps the price, the variant choice, stock, and the add-to-cart button in one place. Trust badges and delivery notes sit next to the button, where people look when they hesitate. On a phone, a sticky bar brings the button back after it scrolls away. A low-stock line shows only when Shopify is tracking inventory and the quantity is actually low.

**Product comparison** (`sections/product-comparison.liquid`). When two or three products do similar jobs, a table stops people from opening three tabs and leaving. Highlight one column when you want a default choice. Type `Yes` or `No` in a cell and it renders as a check or a cross, with the word still there for screen readers.

**Bundle builder** (`sections/bundle-builder.liquid`). People who came for one product often need a second. This lists the current product plus up to three companions, with a running total. Every line is added at its real price. The section does not pretend a bundle discount exists. If you have a discount code, say so in the note.

**Free shipping bar** (`sections/shipping-progress.liquid`). A goal that is close gets finished. The bar reads the cart total and says how much is left, or that shipping is free. Put it on the cart page. Turn on "Place inside the cart drawer" and add the section to the header group if you want it in the drawer too. This theme already does both.

**Testimonials** (`sections/testimonials.liquid`). A short quote from a real buyer answers "will this be worth it?" faster than more product copy. Stars are optional. Leave the rating at 0 to hide them. The average line calls them notes, not verified reviews, because these are quotes you type in. Do not mark up ratings you cannot stand behind.

**FAQ accordion** (`sections/faq-accordion.liquid`). Shipping, returns, and care questions show up at the bottom of the page, right when someone is looking for a reason to wait. The accordion is a `details` element, so it works with the keyboard and without JavaScript. When a question has both a heading and an answer, the section prints FAQ structured data for search engines.

## Install the theme

1. Zip this folder so the zip contains `layout`, `sections`, `templates`, and the rest at the top level. Do not zip the parent folder.
2. In Shopify admin, go to Online Store, then Themes, then Add theme, then Upload zip.
3. Open the theme editor. The product template already includes CRO product, the bundle, and the FAQ. The home page includes testimonials, the comparison, and the FAQ. The cart page includes the shipping bar.

The sample product names in the presets are placeholders. Connect real products in the theme editor. Until you do, the comparison table shows the sample titles and prices as plain text.

## Copy the sections into Dawn

Copy these files into your theme:

- `sections/cro-product.liquid`
- `sections/product-comparison.liquid`
- `sections/bundle-builder.liquid`
- `sections/shipping-progress.liquid`
- `sections/testimonials.liquid`
- `sections/faq-accordion.liquid`
- `snippets/icon.liquid`
- `snippets/shipping-progress.liquid`

Leave this theme's header, footer, and cart drawer behind. Dawn already has those.

Each section carries its own English strings in the schema, so you do not have to edit Dawn's locale files for the buttons and labels. Storefront text still uses the `t` filter, and merchants can edit the strings in the language editor.

Then, in the theme editor:

1. On a product template, add **CRO product**. It replaces the usual product section, so remove the old one if both would show.
2. Add **Bundle builder** under it, and pick the companion products.
3. Add **FAQ accordion**, **Testimonials**, or **Product comparison** on the templates where you want them.
4. For the shipping bar, add **Free shipping bar** to the header group and turn on **Place inside the cart drawer**. Add it to the cart template as well, with that setting off, so the cart page has its own bar.

If the drawer in your theme rebuilds itself and the bar disappears, paste this just under the drawer heading in `snippets/cart-drawer.liquid`:

```liquid
{% render 'shipping-progress', threshold: 75, inject: false, section_id: 'cart-drawer' %}
```

Change `75` to your free-shipping goal.

## Settings

Every section has a color scheme, top padding, and bottom padding. Color schemes come from the theme settings, the same way they do in Dawn.

**CRO product.** Show or hide the vendor and the description. The sticky bar is on by default and only appears on screens under 750px, after the main button has scrolled away. Low stock threshold defaults to 8. Trust badge blocks pick an icon and a line of text. Delivery note blocks have a heading and a short paragraph. You can also drop an app block in, for a reviews app or similar.

**Product comparison.** Up to four product columns and as many feature rows as you need (16 blocks total). A column can use a product picker, or a heading, price, image, and link if the product is not in the catalog yet. One column can be highlighted. Feature cells read left to right as column 1 through column 4.

**Bundle builder.** On a product page the first row is the product you are looking at, and it stays included. Companion blocks are the extra products. If the main product section is on the same page, the bundle follows its variant. The note under the button is yours to rewrite. There is no discount setting on purpose.

**Free shipping bar.** The goal is a number in your store currency, without a symbol. 75 means $75 in a US store. The math uses cents, so it fits dollars, euros, and pounds. The bar uses the cart total after discounts. "Place inside the cart drawer" moves a copy of the bar under the drawer heading and hides the original so it does not sit in the header.

**Testimonials.** Each quote has text, a name, a detail line, an optional photo, and a rating from 0 to 5. "Show average rating" adds one line above the grid when at least one quote has stars.

**FAQ accordion.** Each block is a question and a rich text answer. "Open the first question" is on by default. "Only one question open at a time" needs JavaScript. Structured data is printed only for questions that have both a question and an answer.

## Screenshots

These were rendered on this machine with a small Liquid harness and sample products (a made-up studio catalog, Field & Kiln). They are not captures of a live Shopify store. There is no store connected here, so `shopify theme dev` could not run.

![Product page on a desktop screen](docs/screenshots/product-desktop.png)

![Product page on a phone](docs/screenshots/product-mobile.png)

![Home page on a desktop screen](docs/screenshots/home-desktop.png)

![Home page on a phone](docs/screenshots/home-mobile.png)

![Cart page on a desktop screen](docs/screenshots/cart-desktop.png)

![Cart page on a phone](docs/screenshots/cart-mobile.png)

![Cart drawer on a desktop screen](docs/screenshots/cart-drawer-desktop.png)

![Cart drawer on a phone](docs/screenshots/cart-drawer-mobile.png)

## Checking the theme

Shopify's theme check passes with no offenses:

```bash
npm install
npm run check
```

To rebuild the screenshots you need Google Chrome and:

```bash
npm run preview
```

The preview script is only for local rendering. It is not part of the theme a merchant uploads.

## License

MIT. See [LICENSE](LICENSE).
