import React from 'react';
import { Activity, Building2, GraduationCap, Hospital, Hotel, Layers3, ShoppingBag, Stethoscope, Utensils, WandSparkles } from 'lucide-react';

const marks = {Activity,Building2,GraduationCap,Hospital,Hotel,ShoppingBag,Stethoscope,Utensils,WandSparkles};

export default function NicheGlyph({name,size}){
  const Mark = marks[name] || Layers3;
  return <Mark size={size} aria-hidden="true"/>;
}
