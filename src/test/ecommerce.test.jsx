import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { createProject } from '../data.js';
import {
  canCommerce, cartTotals, COMMERCE_ROLE_PROJECT_ROLES, commerceProducts,
  COMMERCE_SECTION_SETTINGS, ensureCommerceConfig, filteredProducts,
  makeOrder, normalizeCommerceData
} from '../ecommerce/ecommerceData.js';

function seedCommerce(){
  const project = createProject({name:'Northwind Goods',clientBrand:'Northwind Goods',nicheId:'commerce',status:'published'});
  project.id = 'commerce-1';
  project.config = ensureCommerceConfig(project.config);
  project.data = normalizeCommerceData({...project.data,products:commerceProducts()},project.config);
  localStorage.setItem('longitapp.initialized.v1','true');
  localStorage.setItem('longitapp.projects.v1',JSON.stringify([project]));
  localStorage.setItem('longitapp.settings.v1',JSON.stringify({
    workspaceTheme:'dark',clientTheme:'light',lastNiche:'commerce',
    lastProjectId:project.id,imageQuality:0.82,compactPreview:false,workspaceName:'Longitapp'
  }));
  return project;
}

const storedProject = () => JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]')
  .find(project => project.id === 'commerce-1');

const site = () => document.querySelector('.ec-site');

async function openSite(){
  return waitFor(() => {
    const node = site();
    if(!node) throw new Error('E-commerce site not rendered');
    return node;
  });
}

function sessionFor(){
  return {
    access_token:'access-token',
    refresh_token:'refresh-token',
    user:{id:'user-1',email:'owner@example.com'}
  };
}

function createMockAuthClient({initialSession = null,memberships = [],globalRole = 'user'} = {}){
  let session = initialSession;
  const listeners = new Set();
  const notify = (event,next) => listeners.forEach(listener => listener(event,next));
  const tableQuery = table => ({
    select: () => ({
      eq: () => table === 'profiles'
        ? {single: async () => ({data:{global_role:globalRole,full_name:'Test User'},error:null})}
        : Promise.resolve({data:memberships,error:null})
    })
  });
  return {
    auth:{
      getSession: async () => ({data:{session},error:null}),
      onAuthStateChange: listener => {
        listeners.add(listener);
        return {data:{subscription:{unsubscribe:() => listeners.delete(listener)}}};
      },
      signOut: async () => { session = null; notify('SIGNED_OUT',null); return {error:null}; }
    },
    from: vi.fn(table => tableQuery(table))
  };
}

async function addToteToCart(user){
  await user.click(within(site()).getByRole('button',{name:'View Everyday Carry Tote'}));
  const quick = screen.getByRole('dialog',{name:'Everyday Carry Tote'});
  await user.click(within(quick).getByRole('button',{name:'Add to cart'}));
  return screen.getByRole('dialog',{name:'Your cart'});
}

describe('E-commerce marketplace contracts', () => {
  it('maps marketplace roles to existing project roles and permissions', () => {
    expect(COMMERCE_ROLE_PROJECT_ROLES.customer).toEqual(['client','viewer']);
    expect(COMMERCE_ROLE_PROJECT_ROLES.seller).toEqual(['editor']);
    expect(COMMERCE_ROLE_PROJECT_ROLES.admin).toEqual(['owner']);

    expect(canCommerce('customer','checkout')).toBe(true);
    expect(canCommerce('customer','sellers')).toBe(false);
    expect(canCommerce('seller','products')).toBe(true);
    expect(canCommerce('seller','sellers')).toBe(false);
    expect(canCommerce('admin','moderation')).toBe(true);
    expect(canCommerce('admin','checkout')).toBe(false);
    expect(canCommerce('unknown','browse')).toBe(false);
  });

  it('adds commerce defaults without replacing current section settings', () => {
    const cfg = ensureCommerceConfig({
      sections:['hero','featured'],
      sectionSettings:{featured:{title:'Client edit',showPrices:false}}
    });
    expect(cfg.sections).toEqual(['hero','featured']);
    expect(cfg.commerce.sectionsCustomized).toBe(false);
    expect(cfg.commerce.coupon).toBe('WELCOME10');
    expect(cfg.sectionSettings.featured).toEqual(expect.objectContaining({title:'Client edit',showPrices:false}));
    expect(COMMERCE_SECTION_SETTINGS['ec-promos'].title).toBeTruthy();
    expect(cfg.sectionSettings['ec-categories'].title).toBe('Shop by category');
  });

  it('calculates cart totals with an explicit coupon code', () => {
    const cfg = ensureCommerceConfig();
    const cart = [{id:'p1',price:1000,qty:2},{id:'p2',price:500,qty:1}];
    expect(cartTotals(cart,cfg)).toEqual({subtotal:2500,discount:0,shipping:99,total:2599});
    expect(cartTotals(cart,cfg,'welcome10')).toEqual({subtotal:2500,discount:250,shipping:99,total:2349});
    expect(cartTotals([{id:'p1',price:5000,qty:1}],cfg,'WELCOME10'))
      .toEqual({subtotal:5000,discount:500,shipping:99,total:4599});
    expect(cartTotals(cart,cfg,'WELCOME10','Express'))
      .toEqual({subtotal:2500,discount:250,shipping:149,total:2399});
    expect(cartTotals([],cfg)).toEqual({subtotal:0,discount:0,shipping:0,total:0});
  });

  it('filters and sorts the marketplace catalogue', () => {
    const products = commerceProducts();
    expect(filteredProducts(products,{query:'ceramic'}).map(p => p.name)).toEqual(['Ceramic Studio Set']);
    expect(filteredProducts(products,{category:'Lighting'})).toHaveLength(4);
    expect(filteredProducts(products,{sort:'price-low'})[0].name).toBe('Ribbed Glass Carafe');
    expect(filteredProducts(products,{sort:'price-high'})[0].name).toBe('Arc Floor Lamp');
    const popular = filteredProducts(products,{sort:'popularity'});
    expect(popular[0].name).toBe('Paper Pendant Shade');
    expect(popular.at(-1).name).toBe('Everyday Carry Tote');
    expect(filteredProducts(products,{sort:'newest'})[0].name).toBe('Paper Pendant Shade');

    const refined = filteredProducts(products,{brands:['Clay & Form'],rating:4.8,available:true,min:1500,max:2500});
    expect(refined.length).toBeGreaterThan(0);
    expect(refined.every(p => p.brand === 'Clay & Form' && p.rating >= 4.8 && p.stock > 0 && p.price >= 1500 && p.price <= 2500)).toBe(true);
    expect(filteredProducts(products,{available:true,min:9000})).toHaveLength(0);
  });

  it('creates demo orders with the supplied coupon and no real payment claim', () => {
    const order = makeOrder(
      [{id:'p1',price:1000,qty:1}],
      ensureCommerceConfig(),
      {name:'Asha Rao',email:'asha@example.com',line:'12 Main Street',city:'Pune',pincode:'411001',shipping:'Express'},
      'WELCOME10'
    );
    expect(order.subtotal).toBe(1000);
    expect(order.discount).toBe(100);
    expect(order.shipping).toBe(149);
    expect(order.total).toBe(1049);
    expect(order.address).toBe('12 Main Street, Pune, 411001');
    expect(order.shippingMethod).toBe('Express');
    expect(order.payment).toBe('Demo checkout — no real payment');
    expect(order.status).toBe('Placed');
    expect(order.timeline[0].label).toBe('Order placed');
  });
});

describe('E-commerce public marketplace', () => {
  it('renders an isolated premium shop with search suggestions and a full PDP', async () => {
    seedCommerce();
    window.location.hash = '#/p/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await openSite();

    expect(document.querySelector('.app')).toBeNull();
    expect(document.querySelector('.coach-site')).toBeNull();
    expect(within(site()).getByText(/FREE SHIPPING OVER/)).toBeInTheDocument();
    expect(within(site()).getByRole('button',{name:'Shop',exact:true})).toBeInTheDocument();
    expect(within(site()).getByText('Trending now')).toBeInTheDocument();
    expect(within(site()).getByText('Stores worth knowing')).toBeInTheDocument();
    expect(site().querySelectorAll('.ec-shelf-card').length).toBeGreaterThan(0);

    const search = within(site()).getByRole('textbox',{name:'Search products'});
    await user.type(search,'Ceramic');
    expect(within(site()).getByText('SUGGESTIONS')).toBeInTheDocument();
    await user.click(within(site().querySelector('.ec-suggest')).getByRole('button',{name:/Ceramic Studio Set/}));

    await waitFor(() => expect(within(site()).getByRole('heading',{name:'Ceramic Studio Set',level:1})).toBeInTheDocument());
    expect(site().querySelectorAll('.ec-gallery-thumbs button')).toHaveLength(3);
    await user.click(within(site()).getByRole('button',{name:'Ceramic Studio Set view 2'}));
    expect(site().querySelectorAll('.ec-gallery-thumbs button')[1].className).toContain('active');
    await user.click(site().querySelector('.ec-gallery-main'));
    expect(site().querySelector('.ec-gallery').className).toContain('zoomed');
    expect(within(site()).getByText('Product specifications')).toBeInTheDocument();
    expect(within(site()).getByText(/Sold by/)).toBeInTheDocument();
  });

  it('filters, sorts, switches layout, loads more and shows an empty state', async () => {
    seedCommerce();
    window.location.hash = '#/p/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await openSite();
    await user.click(within(site()).getByRole('button',{name:'Shop',exact:true}));

    expect(site().querySelectorAll('.product-card')).toHaveLength(6);
    await user.click(within(site()).getByRole('button',{name:'Load more pieces'}));
    expect(site().querySelectorAll('.product-card')).toHaveLength(12);

    await user.selectOptions(within(site()).getByLabelText('Category'),'Home');
    expect(site().querySelectorAll('.product-card')).toHaveLength(4);
    await user.selectOptions(within(site()).getByLabelText('Sort'),'price-low');
    expect(site().querySelector('.product-card h3').textContent).toBe('Ribbed Glass Carafe');

    await user.click(within(site()).getByRole('button',{name:'List view'}));
    expect(site().querySelectorAll('.ec-row-product')).toHaveLength(4);

    await user.click(within(site()).getByRole('button',{name:/Filters/}));
    const filters = screen.getByRole('dialog',{name:'Product filters'});
    await user.click(within(filters).getByLabelText('In stock only'));
    await user.type(within(filters).getByRole('textbox',{name:'Maximum price'}),'1500');
    await user.click(within(filters).getByRole('button',{name:'Show products'}));
    expect(site().querySelectorAll('.ec-row-product')).toHaveLength(1);
    expect(within(site()).getByText('Ribbed Glass Carafe')).toBeInTheDocument();

    await user.type(within(site()).getByRole('textbox',{name:'Search marketplace products'}),'no-such-piece');
    expect(within(site()).getByText('No pieces found')).toBeInTheDocument();
    await user.click(within(site()).getByRole('button',{name:'Clear all filters'}));
    expect(site().querySelectorAll('.ec-row-product')).toHaveLength(6);
  });

  it('adds selected variants, applies a coupon and completes full demo checkout', async () => {
    seedCommerce();
    window.location.hash = '#/p/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await openSite();
    await user.click(within(site()).getByRole('button',{name:'View Everyday Carry Tote'}));
    const quick = screen.getByRole('dialog',{name:'Everyday Carry Tote'});
    await user.click(within(quick).getByRole('button',{name:'View full details'}));

    expect(within(site()).getByRole('heading',{name:'Everyday Carry Tote',level:1})).toBeInTheDocument();
    await user.click(within(site()).getByRole('button',{name:'Select Charcoal'}));
    await user.click(within(site()).getByRole('button',{name:'Select Large'}));
    await user.click(within(site()).getByRole('button',{name:/Add to cart/}));
    await user.click(within(site()).getByRole('button',{name:'Open cart'}));

    const cart = screen.getByRole('dialog',{name:'Your cart'});
    expect(within(cart).getByText(/Charcoal · Large/)).toBeInTheDocument();
    await user.type(within(cart).getByRole('textbox',{name:'Coupon code'}),'WELCOME10');
    await user.click(within(cart).getByRole('button',{name:'Apply'}));
    expect(within(cart).getByText(/₹130/)).toBeInTheDocument();

    await user.click(within(cart).getByRole('button',{name:'Proceed to checkout'}));
    const checkout = site().querySelector('.ec-checkout');
    expect(checkout).not.toBeNull();
    await user.type(within(checkout).getByPlaceholderText('Full name'),'Asha Rao');
    await user.type(within(checkout).getByPlaceholderText('you@example.com'),'asha@example.com');
    await user.type(within(checkout).getByPlaceholderText('Flat, street, area'),'12 Main Street');
    await user.type(within(checkout).getByPlaceholderText('City'),'Pune');
    await user.type(within(checkout).getByPlaceholderText('PIN code'),'411001');
    await user.click(within(checkout).getByRole('button',{name:'Place demo order'}));

    await waitFor(() => expect(site().querySelector('.ec-confirmation')).not.toBeNull());
    expect(within(site()).getByText(/Demo order placed successfully/)).toBeInTheDocument();
    expect(within(site()).getAllByText(/no real payments/i).length).toBeGreaterThan(0);
    await waitFor(() => {
      const project = storedProject();
      expect(project.data.cart).toHaveLength(0);
      expect(project.data.orders).toHaveLength(1);
      expect(project.data.orders[0].items[0].color).toBe('Charcoal');
      expect(project.data.orders[0].items[0].size).toBe('Large');
      expect(project.data.orders[0].discount).toBe(130);
      expect(project.data.orders[0].payment).toBe('Demo checkout — no real payment');
    });
  });

  it('keeps the compact cart checkout to name/email and opens order history', async () => {
    seedCommerce();
    window.location.hash = '#/p/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await openSite();
    const cart = await addToteToCart(user);

    expect(within(cart).getByPlaceholderText('Full name')).toBeInTheDocument();
    expect(within(cart).getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(within(cart).queryByPlaceholderText('City')).toBeNull();
    await user.type(within(cart).getByPlaceholderText('Full name'),'Meera Iyer');
    await user.type(within(cart).getByPlaceholderText('you@example.com'),'meera@example.com');
    await user.click(within(cart).getByRole('button',{name:'Place demo order'}));

    await waitFor(() => expect(within(site()).getByRole('heading',{name:'Order history'})).toBeInTheDocument());
    await waitFor(() => expect(storedProject().data.orders).toHaveLength(1));
  });

  it('saves products to a wishlist and moves them into the cart', async () => {
    seedCommerce();
    window.location.hash = '#/p/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await openSite();

    const featured = site().querySelector('.ec-featured');
    await user.click(within(featured).getByRole('button',{name:'Save Everyday Carry Tote to wishlist'}));
    await user.click(within(site()).getByRole('button',{name:/Open wishlist, 1 saved/}));

    expect(within(site()).getByRole('heading',{name:'Your wishlist'})).toBeInTheDocument();
    expect(within(site().querySelector('.ec-wishlist-move')).getByText('Everyday Carry Tote')).toBeInTheDocument();
    await user.click(within(site().querySelector('.ec-wishlist-move')).getByRole('button',{name:/Move to cart/}));

    await waitFor(() => {
      const project = storedProject();
      expect(project.data.cart.some(item => item.id === 'product-1')).toBe(true);
      expect(project.data.wishlist).not.toContain('product-1');
    });
    expect(within(site()).getByText('Nothing saved yet')).toBeInTheDocument();
  });
});

describe('E-commerce studio isolation', () => {
  it('offers only commerce sections and a Store tab', async () => {
    seedCommerce();
    window.location.hash = '#/studio/commerce-1';
    const user = userEvent.setup();
    render(<App/>);

    await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
    expect(screen.getByRole('button',{name:'Store'})).toBeInTheDocument();
    await user.click(screen.getByRole('button',{name:'Sections'}));
    expect(document.querySelectorAll('.section-row')).toHaveLength(5);

    await user.click(screen.getByRole('button',{name:'Add section'}));
    const options = document.querySelector('.add-options');
    expect(within(options).getByRole('button',{name:/Promotional banners/})).toBeInTheDocument();
    expect(within(options).getByRole('button',{name:/Customer testimonials/})).toBeInTheDocument();
    expect(within(options).queryByRole('button',{name:/Learning path/})).toBeNull();
    expect(within(options).queryByRole('button',{name:/Instructor spotlight/})).toBeNull();

    await user.click(within(options).getByRole('button',{name:/Promotional banners/}));
    expect(document.querySelectorAll('.section-row')).toHaveLength(6);
    await waitFor(() => expect(storedProject().config.commerce.sectionsCustomized).toBe(true));
    expect(document.querySelector('.preview-frame .ec-promos')).not.toBeNull();
  });

  it('removes a commerce section from the live preview and persists the flag', async () => {
    seedCommerce();
    window.location.hash = '#/studio/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
    expect(document.querySelector('.preview-frame .ec-promos')).not.toBeNull();

    await user.click(screen.getByRole('button',{name:'Sections'}));
    await user.click(screen.getByRole('button',{name:'Add section'}));
    await user.click(within(document.querySelector('.add-options')).getByRole('button',{name:/Promotional banners/}));
    const row = [...document.querySelectorAll('.section-row')].find(item => item.textContent.includes('Promotional banners'));
    expect(row).toBeTruthy();
    await user.click(within(row).getByTitle('Remove'));

    expect(document.querySelector('.preview-frame .ec-promos')).toBeNull();
    await waitFor(() => expect(storedProject().config.commerce.sectionsCustomized).toBe(true));
  });

  it('edits marketplace products in the Store tab', async () => {
    seedCommerce();
    window.location.hash = '#/studio/commerce-1';
    const user = userEvent.setup();
    render(<App/>);
    await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
    await user.click(screen.getByRole('button',{name:'Store'}));

    const product = [...document.querySelectorAll('.ec-studio-card')]
      .find(card => card.textContent.includes('Everyday Carry Tote'));
    expect(product).toBeTruthy();
    await user.click(within(product).getByTitle('Edit product'));
    const name = within(product).getByDisplayValue('Everyday Carry Tote');
    await user.clear(name);
    await user.type(name,'Everyday Carry Tote Deluxe');

    await waitFor(() => expect(storedProject().data.products[0].name).toBe('Everyday Carry Tote Deluxe'));
    expect(document.querySelector('.preview-frame')).not.toBeNull();
  });
});

describe('E-commerce role dashboards', () => {
  it('gives customers only account navigation', async () => {
    seedCommerce();
    window.location.hash = '#/commerce/customer/commerce-1';
    const user = userEvent.setup();
    render(<App/>);

    expect(await screen.findByText('Shop, track orders and save favourites.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-customer')).not.toBeNull();
    expect(document.querySelector('.app')).toBeNull();
    const side = document.querySelector('.ec-side');
    expect(within(side).getByRole('button',{name:/My orders/})).toBeInTheDocument();
    expect(within(side).getByRole('button',{name:/Order tracking/})).toBeInTheDocument();
    expect(within(side).queryByRole('button',{name:/Product management/})).toBeNull();
    expect(within(side).queryByRole('button',{name:/Seller approvals/})).toBeNull();

    await user.click(within(side).getByRole('button',{name:/Order tracking/}));
    expect(screen.getByRole('heading',{name:'Order tracking'})).toBeInTheDocument();
  });

  it('limits sellers to their own products and persists inventory changes', async () => {
    seedCommerce();
    window.location.hash = '#/commerce/seller/commerce-1';
    const user = userEvent.setup();
    render(<App/>);

    expect(await screen.findByText('Manage your store, stock, orders and earnings.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-seller')).not.toBeNull();
    const side = document.querySelector('.ec-side');
    expect(within(side).queryByRole('button',{name:/Seller approvals/})).toBeNull();
    expect(within(side).queryByRole('button',{name:/Customer management/})).toBeNull();

    await user.click(within(side).getByRole('button',{name:/Product management/}));
    expect(screen.getByRole('heading',{name:'Product management'})).toBeInTheDocument();
    expect(screen.getByText('Minimal Desk Lamp')).toBeInTheDocument();
    expect(screen.queryByText('Ceramic Studio Set')).toBeNull();

    await user.click(within(side).getByRole('button',{name:/Inventory/}));
    const row = screen.getByText('Minimal Desk Lamp').closest('tr');
    await user.click(within(row).getByRole('button',{name:'+10'}));
    await waitFor(() => {
      const product = storedProject().data.products.find(item => item.name === 'Minimal Desk Lamp');
      expect(product.stock).toBe(52);
    });
  });

  it('gives admins platform moderation without seller-only actions', async () => {
    seedCommerce();
    window.location.hash = '#/commerce/admin/commerce-1';
    const user = userEvent.setup();
    render(<App/>);

    expect(await screen.findByText('Approve sellers, moderate catalogue and monitor the platform.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-admin')).not.toBeNull();
    const side = document.querySelector('.ec-side');
    expect(within(side).getByRole('button',{name:/Seller approvals/})).toBeInTheDocument();
    expect(within(side).queryByRole('button',{name:/Product management/})).toBeNull();

    await user.click(within(side).getByRole('button',{name:/Product moderation/}));
    const row = screen.getByText('Ceramic Studio Set').closest('tr');
    await user.click(within(row).getByRole('button',{name:'Hide'}));
    await waitFor(() => {
      const product = storedProject().data.products.find(item => item.name === 'Ceramic Studio Set');
      expect(product.active).toBe(false);
    });
  });

  it('blocks a viewer from the seller dashboard in Supabase mode', async () => {
    seedCommerce();
    const client = createMockAuthClient({initialSession:sessionFor(),memberships:[{project_id:'commerce-1',role:'viewer'}]});
    window.location.hash = '#/commerce/seller/commerce-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Access restricted'})).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-seller')).toBeNull();
    expect(client.from).toHaveBeenCalledWith('project_members');
  });

  it('allows an editor seller and blocks the same editor from admin', async () => {
    seedCommerce();
    const client = createMockAuthClient({initialSession:sessionFor(),memberships:[{project_id:'commerce-1',role:'editor'}]});
    window.location.hash = '#/commerce/seller/commerce-1';
    const first = render(<App authEnabled authClient={client}/>);
    expect(await screen.findByText('Manage your store, stock, orders and earnings.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-seller')).not.toBeNull();
    first.unmount();

    window.location.hash = '#/commerce/admin/commerce-1';
    render(<App authEnabled authClient={client}/>);
    expect(await screen.findByRole('heading',{name:'Access restricted'})).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-admin')).toBeNull();
  });

  it('allows an owner admin and a client customer with the mapped project roles', async () => {
    seedCommerce();
    const client = createMockAuthClient({
      initialSession:sessionFor(),
      memberships:[
        {project_id:'commerce-1',role:'owner'},
        {project_id:'customer-project',role:'client'}
      ]
    });
    window.location.hash = '#/commerce/admin/commerce-1';
    const first = render(<App authEnabled authClient={client}/>);
    expect(await screen.findByText('Approve sellers, moderate catalogue and monitor the platform.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-admin')).not.toBeNull();
    first.unmount();

    window.location.hash = '#/commerce/customer/customer-project';
    render(<App authEnabled authClient={client}/>);
    expect(await screen.findByText('Shop, track orders and save favourites.')).toBeInTheDocument();
    expect(document.querySelector('.ec-dash-customer')).not.toBeNull();
  });
});
