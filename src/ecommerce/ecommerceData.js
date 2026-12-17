// E-commerce Marketplace data contracts.
// Everything stays inside the project's existing `data` / `config` JSON so the
// Longitapp store, history, undo/redo and storage keys remain unchanged.
// No other niche reads or writes these helpers.

import { DEFAULT_CONFIG, clone, img, mergeConfig, uid } from '../data.js';

export const COMMERCE_ROLES = {
  customer:{id:'customer',label:'Customer',icon:'ShoppingBag',description:'Shop, track orders and save favourites.'},
  seller:{id:'seller',label:'Seller',icon:'Store',description:'Manage your store, stock, orders and earnings.'},
  admin:{id:'admin',label:'Marketplace admin',icon:'ShieldCheck',description:'Approve sellers, moderate catalogue and monitor the platform.'}
};

// Map marketplace roles onto the existing Supabase project-role contract.
// `platform_admin` keeps the existing global bypass in ProtectedRoute.
export const COMMERCE_ROLE_PROJECT_ROLES = {
  customer:['client','viewer'],
  seller:['editor'],
  admin:['owner']
};

export const COMMERCE_PERMISSIONS = {
  customer:['browse','cart','checkout','wishlist','orders','profile','addresses','notifications'],
  seller:['browse','store','products','inventory','orders','analytics','reviews','settings'],
  admin:['browse','customers','sellers','approval','moderation','categories','orders','commission','reports','settings']
};

export function canCommerce(role,permission){
  return Boolean(COMMERCE_PERMISSIONS[role]?.includes(permission));
}

// New sections are additive. Existing commerce projects keep their saved
// section order; these options only appear in the commerce section library.
export const COMMERCE_SECTION_SETTINGS = {
  'ec-promos':{title:'This week’s edit',one:'Considered essentials',two:'Made to last',button:'Shop the edit'},
  'ec-categories':{title:'Shop by category',note:'Find the pieces that fit your world.'},
  'ec-trending':{title:'Trending now',note:'What everyone is reaching for this week.'},
  'ec-new':{title:'New arrivals',note:'Just landed, carefully chosen.'},
  'ec-bestsellers':{title:'Best sellers',note:'Tried, tested and loved.'},
  'ec-sellers':{title:'Stores worth knowing',note:'Independent makers with an eye for detail.'},
  'ec-testimonials':{title:'Kind words from real customers',note:'Thoughtful shopping, from start to finish.'}
};

const COMMERCE_DEFAULTS = {
  heroLayout:'editorial',        // editorial | campaign | gallery
  productCardStyle:'boutique',   // boutique | minimal | editorial
  sectionAnimations:true,
  sectionsCustomized:false,
  showSuggestions:true,
  freeShippingThreshold:4999,
  coupon:'WELCOME10',
  promos:[
    {id:'promo-1',tag:'NEW SEASON',title:'The everyday edit',body:'Quiet luxury for the things you use every day.',image:'photo-1483985988355-763728e1935b',cta:'Explore the edit'},
    {id:'promo-2',tag:'MADE TO LAST',title:'Objects with a story',body:'Small-batch pieces from studios we admire.',image:'photo-1490481651871-ab68de25d43d',cta:'Meet the makers'}
  ],
  sellers:[
    {id:'seller-atelier',name:'Atelier Studio',tag:'Home & living',rating:4.9,image:'photo-1441986300917-64674bd600d8',description:'Considered objects for slower mornings and better evenings.'},
    {id:'seller-north',name:'Northline Goods',tag:'Everyday carry',rating:4.8,image:'photo-1556905055-8f358a7a47b2',description:'Practical pieces, quietly designed and built to travel.'},
    {id:'seller-clay',name:'Clay & Form',tag:'Ceramics',rating:4.9,image:'photo-1493106641515-6b5631de4bb9',description:'Hand-finished ceramics made in small batches.'}
  ],
  commissionRate:12
};

export function ensureCommerceConfig(raw){
  const cfg = mergeConfig(DEFAULT_CONFIG,raw||{});
  cfg.commerce = mergeConfig(COMMERCE_DEFAULTS,cfg.commerce||{});
  cfg.sectionSettings = mergeConfig({...DEFAULT_CONFIG.sectionSettings,...COMMERCE_SECTION_SETTINGS},cfg.sectionSettings||{});
  cfg.features = mergeConfig(DEFAULT_CONFIG.features,cfg.features||{});
  return cfg;
}

export const money = value => Number(String(value ?? '').replace(/[^\d.]/g,'')) || 0;

export function inr(value){
  try { return `₹${Number(value||0).toLocaleString('en-IN')}`; }
  catch { return `₹${value||0}`; }
}

const FALLBACK_IMAGES = [
  'photo-1441986300917-64674bd600d8','photo-1490481651871-ab68de25d43d',
  'photo-1483985988355-763728e1935b','photo-1523275335684-37898b6baf30'
];

const STARTER_PRODUCT_CATEGORIES = new Map([
  ['Everyday Carry Tote','Essentials'],
  ['Ceramic Studio Set','Home'],
  ['Minimal Desk Lamp','Lighting']
]);

export function commerceProducts(){
  const seed = [
    ['Everyday Carry Tote','₹1,299','Essentials','Northline Goods',4.8,128,'photo-1553062407-98eeb64c6a62'],
    ['Ceramic Studio Set','₹2,450','Home','Clay & Form',4.9,86,'photo-1493106641515-6b5631de4bb9'],
    ['Minimal Desk Lamp','₹3,899','Lighting','Atelier Studio',4.7,42,'photo-1507473885765-e6ed057f782c'],
    ['Linen Weekend Shirt','₹2,190','Essentials','Northline Goods',4.6,64,'photo-1598033129183-c4f50c736f10'],
    ['Stoneware Serving Bowl','₹1,840','Home','Clay & Form',4.9,31,'photo-1578749556568-bc2c40e68b61'],
    ['Arc Floor Lamp','₹6,490','Lighting','Atelier Studio',4.8,18,'photo-1507473885765-e6ed057f782c'],
    ['Canvas Field Backpack','₹3,290','Essentials','Northline Goods',4.7,55,'photo-1553062407-98eeb64c6a62'],
    ['Ribbed Glass Carafe','₹1,120','Home','Clay & Form',4.5,73,'photo-1523275335684-37898b6baf30'],
    ['Brass Task Light','₹4,750','Lighting','Atelier Studio',4.8,24,'photo-1540932239986-30128078f3c5'],
    ['Merino Travel Wrap','₹2,990','Essentials','Northline Goods',4.9,39,'photo-1601924994987-69e26d50dc26'],
    ['Hand-thrown Mug Set','₹1,560','Home','Clay & Form',4.7,68,'photo-1514228742587-6b1558fcca3d'],
    ['Paper Pendant Shade','₹2,780','Lighting','Atelier Studio',4.6,27,'photo-1507473885765-e6ed057f782c']
  ];
  return seed.map(([name,price,category,brand,rating,stock,photo],index)=>({
    id:`product-${index+1}`,
    name,
    price:money(price),
    compareAt:index%3===0 ? money(price)+400 : null,
    category,
    brand,
    rating,
    reviews:24+index*7,
    stock,
    active:true,
    seller:brand,
    badge:index===0?'BEST SELLER':index===2?'NEW':index===5?'LIMITED':'',
    description:`${name} is a considered piece from ${brand}, chosen for its quiet detail and everyday usefulness. Made to feel at home in your routine, not just in a photograph.`,
    image:img(photo,900),
    gallery:[img(photo,900),img(FALLBACK_IMAGES[index%FALLBACK_IMAGES.length],900),img(FALLBACK_IMAGES[(index+2)%FALLBACK_IMAGES.length],900)],
    colors:index%2===0?['Sand','Charcoal','Olive']:['Ivory','Clay'],
    sizes:category==='Essentials'?['One size','Large']:[],
    specs:[
      ['Material','Responsibly sourced, chosen for longevity'],
      ['Care','Gentle care, made for everyday use'],
      ['Delivery','Ships in 2–4 working days']
    ]
  }));
}

function normalizeProduct(product,index){
  const source = product && typeof product === 'object' ? product : {name:String(product||'Untitled product')};
  const photo = String(source.image||'').match(/photo-[a-z0-9-]+/)?.[0] || FALLBACK_IMAGES[index%FALLBACK_IMAGES.length];
  const image = source.image || img(photo,900);
  const starterCategory = source.category==='Retail & marketplace' ? STARTER_PRODUCT_CATEGORIES.get(source.name) : undefined;
  return {
    id:source.id || uid('product'),
    name:source.name || 'Untitled product',
    price:money(source.price ?? 0),
    compareAt:source.compareAt ? money(source.compareAt) : null,
    category:starterCategory || source.category || 'Essentials',
    brand:source.brand || 'Independent maker',
    rating:Number(source.rating) || 4.6,
    reviews:Number(source.reviews) || 18,
    stock:Number.isFinite(Number(source.stock)) ? Number(source.stock) : 10,
    active:source.active !== false,
    seller:source.seller || source.brand || 'Independent maker',
    badge:source.badge || '',
    description:source.description || 'A carefully chosen piece for everyday life.',
    image,
    gallery:Array.isArray(source.gallery)&&source.gallery.length ? source.gallery : [image,img(photo,900),img(FALLBACK_IMAGES[(index+1)%FALLBACK_IMAGES.length],900)],
    colors:Array.isArray(source.colors)&&source.colors.length ? source.colors : ['Sand','Charcoal'],
    sizes:Array.isArray(source.sizes) ? source.sizes : [],
    specs:Array.isArray(source.specs)&&source.specs.length ? source.specs : [['Material','Thoughtfully selected'],['Delivery','Ships in 2–4 working days']]
  };
}

const asArray = value => Array.isArray(value) ? value : [];

export function normalizeCommerceData(raw,cfg){
  const source = raw && typeof raw === 'object' ? raw : {};
  const config = ensureCommerceConfig(cfg);
  const products = asArray(source.products).length ? source.products.map(normalizeProduct) : commerceProducts();
  const firstProduct = products[0];
  const categories = asArray(source.categories).length ? source.categories : ['All','Essentials','Home','Lighting'];
  return {
    ...source,
    products,
    categories,
    cart:asArray(source.cart).map(item=>({
      id:item.id, name:item.name||'Product', price:money(item.price), image:item.image||firstProduct?.image||'',
      qty:Math.max(1,Number(item.qty)||1), color:item.color||'', size:item.size||'', seller:item.seller||'Independent maker'
    })),
    wishlist:asArray(source.wishlist).filter(item=>products.some(p=>p.id===item)),
    orders:asArray(source.orders),
    recent:asArray(source.recent),
    messages:asArray(source.messages),
    newsletter:asArray(source.newsletter),
    addresses:asArray(source.addresses).length ? source.addresses : [{id:'address-home',label:'Home',name:'',line:'',city:'',pincode:''}],
    notifications:asArray(source.notifications).length ? source.notifications : [
      {id:uid('note'),title:'Welcome to the marketplace',body:'Your demo account is ready.',date:new Date().toISOString(),read:false}
    ],
    sellers:asArray(source.sellers).length ? source.sellers : config.commerce.sellers,
    sellerApprovals:asArray(source.sellerApprovals).length ? source.sellerApprovals : [
      {id:uid('approval'),name:'Form & Field',category:'Home',status:'Pending',date:new Date().toISOString()}
    ],
    moderation:asArray(source.moderation),
    reviews:asArray(source.reviews).length ? source.reviews : products.slice(0,4).map((p,i)=>({
      id:uid('review'),productId:p.id,name:['Meera S.','Arjun P.','Nisha R.','Dev M.'][i],rating:5,
      body:'Beautiful quality and arrived exactly as described.',reply:'',date:new Date().toISOString()
    })),
    storeProfile:source.storeProfile || {name:config.commerce.sellers[0].name,tagline:'Considered objects for everyday living.',description:config.commerce.sellers[0].description},
    commissionRate:Number(source.commissionRate) || config.commerce.commissionRate
  };
}

export function cartTotals(cart,cfg,coupon='',shippingMethod='Standard'){
  const config = ensureCommerceConfig(cfg);
  const subtotal = asArray(cart).reduce((sum,item)=>sum+money(item.price)*(Number(item.qty)||1),0);
  const discountCode = String(coupon||'').toUpperCase();
  const discount = discountCode === String(config.commerce.coupon||'').toUpperCase() ? Math.round(subtotal*0.1) : 0;
  const afterDiscount = Math.max(0,subtotal-discount);
  const express = String(shippingMethod||'Standard').toLowerCase() === 'express';
  const shipping = afterDiscount === 0 ? 0
    : express ? 149
    : afterDiscount >= money(config.commerce.freeShippingThreshold) ? 0 : 99;
  return {subtotal,discount,shipping,total:afterDiscount+shipping};
}

export function makeOrder(cart,cfg,form,coupon=''){
  const totals = cartTotals(cart,cfg,coupon,form.shipping);
  return {
    id:uid('order'),
    items:clone(cart),
    ...totals,
    total:totals.total,
    name:form.name||'',
    email:form.email||'',
    phone:form.phone||'',
    address:[form.line,form.city,form.pincode].filter(Boolean).join(', '),
    shippingMethod:form.shipping||'Standard',
    payment:form.payment||'Demo checkout — no real payment',
    date:new Date().toISOString(),
    status:'Placed',
    timeline:[
      {label:'Order placed',date:new Date().toISOString(),done:true},
      {label:'Preparing your order',date:'',done:false},
      {label:'Out for delivery',date:'',done:false},
      {label:'Delivered',date:'',done:false}
    ]
  };
}

export function filteredProducts(products,state){
  const query = String(state.query||'').trim().toLowerCase();
  const brandSet = new Set(asArray(state.brands));
  const rating = Number(state.rating)||0;
  let list = asArray(products).filter(p=>p.active!==false);
  if(query) list = list.filter(p=>`${p.name} ${p.brand} ${p.category} ${p.description}`.toLowerCase().includes(query));
  if(state.category && state.category!=='All') list = list.filter(p=>p.category===state.category);
  if(brandSet.size) list = list.filter(p=>brandSet.has(p.brand));
  if(rating) list = list.filter(p=>p.rating>=rating);
  if(state.available) list = list.filter(p=>p.stock>0);
  if(state.min) list = list.filter(p=>money(p.price)>=money(state.min));
  if(state.max) list = list.filter(p=>money(p.price)<=money(state.max));
  const sort = state.sort||'featured';
  if(sort==='price-low') list = [...list].sort((a,b)=>money(a.price)-money(b.price));
  if(sort==='price-high') list = [...list].sort((a,b)=>money(b.price)-money(a.price));
  if(sort==='rating') list = [...list].sort((a,b)=>b.rating-a.rating);
  if(sort==='newest') list = [...list].reverse();
  if(sort==='popularity') list = [...list].sort((a,b)=>b.reviews-a.reviews);
  return list;
}
