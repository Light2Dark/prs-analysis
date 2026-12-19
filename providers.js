// Shared by provider headings and future fund views. See assets/providers/README.md.
const providerIcons={
 AHAM:'assets/providers/aham.ico',
 AIA:'assets/providers/aia.ico',
 AmPRS:'assets/providers/aminvest.png',
 'Hong Leong':'assets/providers/hong-leong.png',
 Kenanga:'assets/providers/kenanga.ico',
 Manulife:'assets/providers/manulife.svg',
 Principal:'assets/providers/principal.ico',
 'Public Mutual':'assets/providers/public-mutual.ico',
 RHB:'assets/providers/rhb.ico'
}
function providerIcon(name){
 const source=providerIcons[name]
 return source?'<img class="provider-icon" data-brand="'+name+'" alt="" width="16" height="16" src="'+source+'">':''
}
