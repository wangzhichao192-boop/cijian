// Add lookup to French prose, including content rendered after navigation.
export function installInlineLookup({text}) {
 const selector='[lang="fr"], #word-detail .reader-extra p, .reader-extra p, .source-excerpt';
 const skip='button,a,input,textarea,select,summary,script,style,[data-lookup],#lookup-dialog,.eyebrow';
 function enhance(){
  observer.disconnect();
  for(const host of document.querySelectorAll(selector)){
   if(host.closest(skip))continue;
   const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
   const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
   for(const node of nodes){
    if(node.parentElement.closest(skip)||!/[A-Za-zÀ-ÿŒœ]/.test(node.textContent))continue;
    const template=document.createElement('template');
    template.innerHTML=text(node.textContent,false);
    node.replaceWith(template.content);
   }
  }
  observer.observe(document.querySelector('main'),{childList:true,subtree:true});
  observer.observe(document.querySelector('#word-detail'),{childList:true,subtree:true});
 }
 const observer=new MutationObserver(enhance);enhance();
}
