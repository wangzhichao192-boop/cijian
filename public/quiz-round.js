// Revise only pending questions; completed answers keep their archived definition.
export function migrateQuestionOrders(ids,orders,answers,cards,history){
 const current=new Map(cards.map(c=>[c.id,c]));
 const choices=c=>[c.answer,...c.distractors];
 const matches=(order,c)=>order.length===4&&new Set(order).size===4&&order.every(x=>choices(c).includes(x));
 const result=[];
 for(let i=0;i<ids.length;i++){
  const card=current.get(ids[i]),order=orders[i],answer=answers[i];
  if(!card||!Array.isArray(order))return null;
  const versions=[card,...history.filter(c=>c.id===card.id)];
  if(!versions.some(c=>matches(order,c)))return null;
  if(answer){
   const original=versions.find(c=>(c.revision||1)===(answer.revision||1));
   if(!original||!matches(order,original))return null;
   result.push(order);continue;
  }
  const available=choices(card),missing=available.filter(x=>!order.includes(x));
  result.push(order.map(x=>available.includes(x)?x:missing.shift()));
 }
 return result;
}
