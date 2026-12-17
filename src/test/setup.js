import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

const memory = new Map();
const storage = {
  getItem:key => memory.has(key) ? memory.get(key) : null,
  setItem:(key,value) => memory.set(key,String(value)),
  removeItem:key => memory.delete(key),
  clear:() => memory.clear(),
  key:index => [...memory.keys()][index] ?? null,
  get length(){ return memory.size; }
};
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true,writable:true});
Object.defineProperty(window,'localStorage',{value:storage,configurable:true,writable:true});

beforeEach(()=>{
  memory.clear();
  window.location.hash = '';
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
});

afterEach(()=>cleanup());

// Canvas and Image are used for upload cropping. Tests do not need real pixels.
let imageDataIndex = 0;
HTMLCanvasElement.prototype.getContext = () => ({ drawImage(){} });
HTMLCanvasElement.prototype.toDataURL = () => `data:image/jpeg;base64,test-${++imageDataIndex}`;
class TestImage {
  set src(value){
    this.naturalWidth = 1600;
    this.naturalHeight = 1000;
    queueMicrotask(()=>this.onload?.());
  }
}
Object.defineProperty(globalThis,'Image',{value:TestImage,configurable:true,writable:true});
Object.defineProperty(window,'Image',{value:TestImage,configurable:true,writable:true});
