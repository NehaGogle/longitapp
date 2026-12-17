export const DINING_BRAND = 'Juniper Table';
export const DINING_MENUS = ['Café','Dining'];
export const DINING_DIETS = ['Vegetarian','Vegan','Contains eggs','Non-vegetarian'];
export const DINING_CONFIG_DEFAULTS = {
  heroSlides:[],
  sections:['hero','trust','featured','story','faq'],
  headerNote:'All-day café & bistro',
  subhead:'Start with a good coffee, stay for seasonal plates, or gather around a table for dinner.',
  footerNote:'Coffee, brunch and dinner at the neighborhood table.'
};
export const DINING_CONTACT = 'hello@junipertable.example';

const dishes = [
  {id:'mushroom-toast',name:'Truffle Mushroom Toast',category:'Brunch',service:'Café',price:320,diet:'Vegetarian',description:'Roasted mushrooms, whipped ricotta and herbs on toasted sourdough.'},
  {id:'avocado-eggs',name:'Avocado & Poached Eggs',category:'Brunch',service:'Café',price:380,diet:'Contains eggs',description:'Smashed avocado, poached eggs and grilled tomatoes on sourdough.'},
  {id:'oat-latte',name:'Iced Vanilla Oat Latte',category:'Coffee & drinks',service:'Café',price:230,diet:'Vegan',description:'Double espresso, oat milk and house vanilla over ice.'},
  {id:'espresso-tonic',name:'Orange Espresso Tonic',category:'Coffee & drinks',service:'Café',price:250,diet:'Vegan',description:'Cold espresso, orange peel and sparkling tonic.'},
  {id:'roasted-burrata',name:'Burrata & Roasted Tomatoes',category:'Small plates',service:'Dining',price:440,diet:'Vegetarian',description:'Burrata, jammy cherry tomatoes, basil and toasted bread.'},
  {id:'tomato-rigatoni',name:'Roasted Tomato Rigatoni',category:'Mains',service:'Dining',price:460,diet:'Vegetarian',description:'Slow-roasted tomato sauce, parmesan-style cheese and fresh basil.'},
  {id:'herb-chicken',name:'Lemon & Herb Chicken',category:'Mains',service:'Dining',price:590,diet:'Non-vegetarian',description:'Roasted chicken, seasonal vegetables and a lemon pan sauce.'},
  {id:'seasonal-bowl',name:'Seasonal Grain Bowl',category:'Mains',service:'Dining',price:410,diet:'Vegan',description:'Warm grains, roasted greens, seeds and a lemon tahini dressing.'},
  {id:'pistachio-tiramisu',name:'Pistachio Tiramisu',category:'Desserts',service:'All day',price:280,diet:'Vegetarian',description:'Eggless espresso-soaked sponge, mascarpone and crushed pistachios.'}
];

export function sampleDiningMenu(){
  return dishes.map((dish,photo)=>({...dish,photo,stock:20,active:true}));
}
