
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tampelli Atelier - Cabine de Fotos</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#fff9ef;color:#49351e;font-family:Arial,sans-serif;text-align:center;padding:20px}
header{padding:18px}
h1{color:#b68b3c;letter-spacing:3px}
main{max-width:650px;margin:auto;background:white;padding:22px;border-radius:20px;box-shadow:0 4px 20px #0001}
select,input,button{padding:12px;border:1px solid #c6a15d;border-radius:9px;margin:6px;max-width:100%}
button{background:#b68b3c;color:white;cursor:pointer}
button:disabled{opacity:.4}
#modelos{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin:15px 0}
.modelo{padding:10px 2px;font-size:12px;border:1px solid #c6a15d;border-radius:8px;background:#fff9ef;color:#49351e}
.modelo.ativo{background:#b68b3c;color:white}
#papel{width:240px;margin:20px auto;background:#fff;padding:12px;box-shadow:0 2px 12px #0002}
#papel canvas{width:100%;display:block}
#aviso{color:#9a7333;font-size:13px}
</style>
</head>
<body>
<header>
<h1>TAMPELLI ATELIER</h1>
<h2>Cabine de Fotos</h2>
<p>Suas lembranças em lindas tirinhas!</p>
</header>

<main>
<h3>1. Escolha sua coleção</h3>
<select id="colecao">
<option value="natal">Natal 🎄</option>
<option value="ano">Ano Novo ✨</option>
</select>

<h3>2. Escolha sua moldura</h3>
<div id="modelos"></div>

<h3>3. Escolha a quantidade de fotos</h3>
<select id="quantidade">
<option value="3">3 fotos</option>
<option value="4">4 fotos</option>
</select>

<h3>4. Envie suas fotos</h3>
<input type="file" id="fotos" accept="image/*" multiple>

<h3>5. Escolha sua frase</h3>
<select id="frase"></select>

<div id="papel">
<canvas id="arte" width="600" height="1500"></canvas>
</div>

<p id="aviso">Envie suas fotos para visualizar sua tirinha.</p>
<p><b>Valor por tirinha: R$ 4,90</b></p>
<button id="baixar">Baixar tirinha em PNG</button>
</main>

<script>
const frases={
 natal:[
 "Nossa magia de Natal",
 "Natal é amor em família",
 "O melhor presente é estar junto",
 "Que nunca falte amor!",
 "Momentos que aquecem o coração"
 ],
 ano:[
 "Que venha um ano de sonhos!",
 "Brilhe, sorria e celebre!",
 "Um novo ano, novas histórias",
 "Que seja leve, lindo e feliz!",
 "Meu melhor começo!"
 ]
};

const cores={
 natal:[
 ["#a51f2d","#f8e5c5"],
 ["#174b35","#f6e6bc"],
 ["#8d2634","#e7c77d"],
 ["#174b35","#d7b56d"],
 ["#7d2531","#ffffff"]
 ],
 ano:[
 ["#b58a36","#fff0c5"],
 ["#8e6727","#ffffff"],
 ["#d5ad57","#6d4c1d"],
 ["#b58a36","#f8e4a9"],
 ["#73501f","#f7dca0"]
 ]
};

let modelo=0;
const canvas=document.getElementById("arte");
const ctx=canvas.getContext("2d");
const arquivos= document.getElementById("fotos");

function montarModelos(){
 const tipo=document.getElementById("colecao").value;
 const area=document.getElementById("modelos");
 area.innerHTML="";
 for(let i=0;i<5;i++){
  const b=document.createElement("button");
  b.className="modelo"+(modelo===i?" ativo":"");
  b.textContent="Modelo "+(i+1);
  b.onclick=()=>{modelo=i;montarModelos();desenhar()};
  area.appendChild(b);
 }
 const f=document.getElementById("frase");
 f.innerHTML='<option value="">Sem frase</option>';
 frases[tipo].forEach(x=>{
  const o=document.createElement("option");
  o.value=x;o.textContent=x;f.appendChild(o);
 });
 desenhar();
}

function carregarImagem(file){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=reject;
  img.src=URL.createObjectURL(file);
 });
}

function centralizarImagem(img,x,y,w,h){
 const escala=Math.max(w/img.width,h/img.height);
 const sw=w/escala,sh=h/escala;
 const sx=(img.width-sw)/2,sy=(img.height-sh)/2;
 ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}

function desenhar(){
 const tipo=document.getElementById("colecao").value;
 const qtd=Number(document.getElementById("quantidade").value);
 const files=Array.from(arquivos.files).slice(0,qtd);
 const [fundo,destaque]=cores[tipo][modelo];
 const frase=document.getElementById("frase").value;
 const largura=600,altura=1500;
 canvas.width=largura;canvas.height=altura;

 ctx.fillStyle=fundo;
 ctx.fillRect(0,0,largura,altura);

 // detalhes decorativos
 ctx.strokeStyle=destaque;
 ctx.lineWidth=9;
 ctx.strokeRect(18,18,564,1464);
 ctx.lineWidth=3;
 ctx.strokeRect(32,32,536,1436);

 ctx.textAlign="center";
 ctx.fillStyle=destaque;
 ctx.font="bold 36px Arial";
 ctx.fillText("TAMPELLI ATELIER",300,78);

 const topo=105;
 const rodape=frase?130:80;
 const espaco=16;
 const disponivel=altura-topo-rodape-35;
 const fotoH=(disponivel-(qtd-1)*espaco)/qtd;
 const imgs=files.map(carregarImagem);
 Promise.all(imgs).then(imagens=>{
  for(let i=0;i<qtd;i++){
   const y=topo+i*(fotoH+espaco);
   ctx.fillStyle=destaque;
   ctx.fillRect(48,y-5,504,fotoH+10);
   if(imagens[i]){
    centralizarImagem(imagens[i],55,y,490,fotoH);
   }else{
    ctx.fillStyle="#fff8e8";
    ctx.fillRect(55,y,490,fotoH);
    ctx.fillStyle="#8b7656";
    ctx.font="28px Arial";
    ctx.fillText("Sua foto "+(i+1),300,y+fotoH/2);
   }
  }

  ctx.fillStyle=destaque;
  ctx.font="bold 29px Arial";
  ctx.fillText(frase||"♥",300,altura-45);
  document.getElementById("aviso").textContent=
   files.length===qtd?"Sua tirinha está pronta!":"Escolha "+qtd+" fotos para completar a tirinha.";
 }).catch(()=>{});
}

arquivos.addEventListener("change",desenhar);
document.getElementById("colecao").addEventListener("change",()=>{
 modelo=0;montarModelos();
});
document.getElementById("quantidade").addEventListener("change",desenhar);
document.getElementById("frase").addEventListener("change",desenhar);

document.getElementById("baixar").onclick=()=>{
 const qtd=Number(document.getElementById("quantidade").value);
 if(arquivos.files.length!==qtd){
  alert("Envie exatamente "+qtd+" fotos antes de baixar.");
  return;
 }
 desenhar();
 setTimeout(()=>{
  const a=document.createElement("a");
  a.download="tirinha-tampelli-atelier.png";
  a.href=canvas.toDataURL("image/png");
  a.click();
 },500);
};

montarModelos();
</script>
</body>
</html>
