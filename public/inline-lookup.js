// Add lookup to French prose, including content rendered after navigation.
export function installInlineLookup({text}) {
 const selector='[lang="fr"]';
 const skip='svg,[data-no-lookup],button,a,input,textarea,select,summary,script,style,[data-lookup],#lookup-dialog,.eyebrow,[data-context-ready],.lexicon-heading,.surface-form';
 const roots=[document.querySelector('main'),document.querySelector('#word-detail')];
 function enhance(hosts){
  observer.disconnect();
  for(const host of hosts){
   if(!host.isConnected)continue;
   if(host.closest(skip))continue;
   if(host.childElementCount===1&&host.firstElementChild.hasAttribute('data-context-ready'))continue;
   const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
   const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
   for(const node of nodes){
    if(node.parentElement.closest(skip)||!/[A-Za-zÀ-ÿŒœ]/.test(node.textContent))continue;
    const template=document.createElement('template');
    template.innerHTML=text(node.textContent,false);
    // Preserve French punctuation wrapping without losing the full-sentence lookup context.
    if(host.closest('.kitchen-book'))for(const button of template.content.querySelectorAll('[data-lookup]')){
     const tail=button.nextSibling;if(tail?.nodeType!==Node.TEXT_NODE)continue;
     const match=tail.textContent.match(/^(?:[ \u00a0\u202f]*[,.;:!?…»])+/u);if(!match)continue;
     const group=document.createElement('span');group.className='kitchen-word-tail';button.before(group);group.append(button,document.createTextNode(match[0]));tail.deleteData(0,match[0].length);
    }
    node.replaceWith(template.content);
   }
  }
  for(const root of roots)observer.observe(root,{childList:true,subtree:true});
 }
 const observer=new MutationObserver(records=>{
  const hosts=new Set();
  for(const record of records)for(const node of record.addedNodes){
   const element=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
   if(!element||element.closest(skip))continue;
   const outer=element.closest(selector);
   if(outer)hosts.add(outer);
   if(node.nodeType===Node.ELEMENT_NODE)for(const inner of node.querySelectorAll(selector))hosts.add(inner);
  }
  if(hosts.size)enhance(hosts);
 });
 enhance(roots.flatMap(root=>[...root.querySelectorAll(selector)]));
}
