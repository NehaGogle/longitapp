// Local image utilities. Uploaded files are downscaled before persistence so
// localStorage is not filled with multi-megabyte data URLs.

export const MAX_IMAGE_EDGE = 1400;

function loadImage(src){
  return new Promise((resolve,reject)=>{
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened. Try a PNG, JPG, WebP or SVG file.'));
    image.src = src;
  });
}

function readAsDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The file could not be read. Please try again.'));
    reader.readAsDataURL(file);
  });
}

export async function prepareImage(file,{maxEdge=MAX_IMAGE_EDGE,quality=0.82}={}){
  if(!file) throw new Error('Choose an image file first.');
  if(!file.type.startsWith('image/')) throw new Error('Only image files can be uploaded here.');
  if(file.size > 12 * 1024 * 1024) throw new Error('Please choose an image smaller than 12 MB.');
  const raw = await readAsDataUrl(file);
  if(file.type === 'image/svg+xml') return {dataUrl:raw,width:maxEdge,height:maxEdge};
  const image = await loadImage(raw);
  const ratio = Math.min(1, maxEdge / Math.max(image.naturalWidth,image.naturalHeight));
  const width = Math.max(1,Math.round(image.naturalWidth*ratio));
  const height = Math.max(1,Math.round(image.naturalHeight*ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if(!ctx) throw new Error('Image processing is not supported in this browser.');
  ctx.drawImage(image,0,0,width,height);
  return {dataUrl:canvas.toDataURL('image/jpeg',quality),width,height};
}

export async function cropImage(dataUrl,{x=50,y=50,scale=100,aspect=16/9}={}){
  if(!dataUrl) return '';
  const image = await loadImage(dataUrl);
  const zoom = Math.max(1,scale/100);
  const visibleW = image.naturalWidth / zoom;
  const visibleH = image.naturalHeight / zoom;
  let cropW = Math.min(visibleW, visibleH * aspect);
  let cropH = cropW / aspect;
  if(cropH > visibleH){ cropH = visibleH; cropW = cropH * aspect; }
  const centerX = visibleW * (Math.max(0,Math.min(100,x))/100);
  const centerY = visibleH * (Math.max(0,Math.min(100,y))/100);
  let sx = centerX - cropW/2;
  let sy = centerY - cropH/2;
  sx = Math.max(0,Math.min(image.naturalWidth-cropW,sx));
  sy = Math.max(0,Math.min(image.naturalHeight-cropH,sy));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cropW); canvas.height = Math.round(cropH);
  const ctx = canvas.getContext('2d');
  if(!ctx) throw new Error('Image processing is not supported in this browser.');
  ctx.drawImage(image,sx,sy,cropW,cropH,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',0.85);
}

export function objectPosition(position){
  const x = Math.max(0,Math.min(100,position?.x ?? 50));
  const y = Math.max(0,Math.min(100,position?.y ?? 50));
  return `${x}% ${y}%`;
}

export function imageTransform(position){
  const scale = Math.max(1,(position?.scale ?? 100)/100);
  return `scale(${scale})`;
}
