// CYBER-SPLIT | Aqui fica a lógica da calculadora.
// Eu uso arrays, objetos, funções, DOM e eventos para montar o rateio.
// Esta função seleciona um elemento HTML usando o seletor que eu informar.
const $ = (selector) => document.querySelector(selector);
// Esta função transforma um número em dinheiro no formato brasileiro.
const money = (value) => value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// Aqui eu guardo os participantes que estão no evento.
let people = ['Você','Alex','Bia','Caio'];
// Neste array eu guardo as despesas e quem pagou cada uma.
let expenses = [
  {id:1,label:'Carne & acompanhamentos',amount:286.90,payer:'Você'},
  {id:2,label:'Bebidas',amount:142.50,payer:'Alex'},
  {id:3,label:'Carvão + gelo',amount:38,payer:'Bia'}
];
let nextId = 4;

// Esta função atualiza a lista de pessoas que podem ser escolhidas como pagadoras.
function renderPayerOptions(){
  const select=$('#payerSelect');
  const previous=select.value;
  select.innerHTML=people.map(name=>`<option value="${escapeHTML(name)}">Pago por: ${escapeHTML(name)}</option>`).join('');
  if(people.includes(previous)) select.value=previous;
}
// Eu uso esta função para evitar que um nome seja interpretado como código HTML.
function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
// Aqui eu somo todas as despesas usando reduce.
function total(){return expenses.reduce((sum,item)=>sum+item.amount,0);}
// Esta função mostra os participantes na tela.
function renderPeople(){
  $('#peopleList').innerHTML=people.map(name=>`<span class="person-pill">${escapeHTML(name)} <button data-remove-person="${escapeHTML(name)}" aria-label="Remover ${escapeHTML(name)}">×</button></span>`).join('');
}
// Esta função mostra cada gasto lançado no evento.
function renderExpenses(){
  $('#expenseList').innerHTML=expenses.map(item=>`<div class="expense-item"><div><span>${escapeHTML(item.label)}</span><small>Pago por ${escapeHTML(item.payer)}</small></div><div><strong>${money(item.amount)}</strong><button data-remove-expense="${item.id}" aria-label="Excluir despesa">×</button></div></div>`).join('');
}
// Aqui eu atualizo os valores e as listas depois de alguma alteração.
function renderSummary(){
  $('#totalAmount').textContent=money(total());
  $('#perPerson').textContent=people.length?money(total()/people.length):money(0);
  renderPeople();renderExpenses();renderPayerOptions();
}
// Esta função pega o nome digitado e adiciona uma pessoa ao evento.
function addPerson(){
  const input=$('#personName');const name=input.value.trim();
  if(!name)return;
  if(people.some(person=>person.toLowerCase()===name.toLowerCase())){input.value='';input.placeholder='Essa pessoa já está na lista';return;}
  people.push(name);input.value='';renderSummary();$('#settlementResult').innerHTML='<span class="result-kicker">PARTICIPANTE ADICIONADO</span><p>Agora inclua as despesas e calcule o rateio.</p>';
}
// Esta função registra uma nova despesa e identifica quem pagou.
function addExpense(){
  const amount=Number($('#expenseAmount').value);
  if(!Number.isFinite(amount)||amount<=0){$('#expenseAmount').focus();return;}
  if(!people.length){$('#settlementResult').innerHTML='<span class="result-kicker">FALTA PARTICIPANTE</span><p>Adicione pelo menos uma pessoa antes de lançar despesas.</p>';return;}
  const label=$('#expenseLabel').value.trim()||$('#eventType').value;
  expenses.push({id:nextId++,label,amount,payer:$('#payerSelect').value||people[0]});
  $('#expenseAmount').value='';$('#expenseLabel').value='';renderSummary();
}
// Aqui eu calculo quanto cada pessoa pagou e quanto deveria pagar.
function calculate(){
  const result=$('#settlementResult');
  if(people.length===0){result.innerHTML='<span class="result-kicker">RATEIO INDISPONÍVEL</span><p>Adicione participantes para continuar.</p>';return;}
  const paid=Object.fromEntries(people.map(person=>[person,0]));
  expenses.forEach(item=>{if(paid[item.payer]!==undefined)paid[item.payer]+=item.amount;});
  const share=total()/people.length;
  const balances=people.map(person=>({name:person,balance:paid[person]-share}));
  const creditors=balances.filter(item=>item.balance>0.005).map(item=>({...item}));
  const debtors=balances.filter(item=>item.balance< -0.005).map(item=>({...item,balance:-item.balance}));
  const transfers=[];let c=0,d=0;
  // Eu uso um algoritmo guloso para combinar quem tem crédito com quem deve, reduzindo as transferências.
  while(c<creditors.length&&d<debtors.length){
    const amount=Math.min(creditors[c].balance,debtors[d].balance);
    if(amount>0.005)transfers.push({from:debtors[d].name,to:creditors[c].name,amount});
    creditors[c].balance-=amount;debtors[d].balance-=amount;
    if(creditors[c].balance<0.005)c++;if(debtors[d].balance<0.005)d++;
  }
  const transferHTML=transfers.length?transfers.map(item=>`<div class="settlement-line"><span>${escapeHTML(item.from)} → ${escapeHTML(item.to)}</span><strong>${money(item.amount)}</strong></div>`).join(''):'<p>Todo mundo está em dia. Rateio zerado!</p>';
  result.innerHTML=`<span class="result-kicker">${escapeHTML($('#eventName').value||$('#eventType').value).toUpperCase()} // RESOLVIDO</span><p>Total: <strong>${money(total())}</strong> · ${people.length} participantes · ${money(share)} por pessoa</p>${transferHTML}`;
}
// Aqui eu conecto os botões e campos às funções que criei.
$('#addPerson').addEventListener('click',addPerson);
$('#personName').addEventListener('keydown',event=>{if(event.key==='Enter')addPerson();});
$('#addExpense').addEventListener('click',addExpense);
$('#expenseAmount').addEventListener('keydown',event=>{if(event.key==='Enter')addExpense();});
$('#settleButton').addEventListener('click',calculate);
$('#peopleList').addEventListener('click',event=>{
  const button=event.target.closest('[data-remove-person]');if(!button)return;
  const name=button.dataset.removePerson;
  if(people.length<=1){$('#settlementResult').innerHTML='<span class="result-kicker">AÇÃO BLOQUEADA</span><p>O evento precisa ter pelo menos uma pessoa.</p>';return;}
  if(expenses.some(item=>item.payer===name)){ $('#settlementResult').innerHTML='<span class="result-kicker">PESSOA COM DESPESA</span><p>Remova ou reassigne as despesas dessa pessoa antes de excluí-la.</p>';return;}
  people=people.filter(person=>person!==name);renderSummary();
});
$('#expenseList').addEventListener('click',event=>{const button=event.target.closest('[data-remove-expense]');if(!button)return;expenses=expenses.filter(item=>item.id!==Number(button.dataset.removeExpense));renderSummary();});
// Esta função limpa o evento inteiro, mas só depois da confirmação.
function resetEvent(){
  const confirmed = window.confirm('Tem certeza que deseja zerar todo o rateio? Os participantes e despesas serão apagados.');
  if(!confirmed)return;

  people = [];
  expenses = [];
  nextId = 1;
  $('#eventType').value = 'Churrasco';
  $('#eventName').value = 'Churrasco de sábado';
  $('#personName').value = '';
  $('#expenseAmount').value = '';
  $('#expenseLabel').value = '';
  renderSummary();
  $('#settlementResult').innerHTML = '<span class="result-kicker">EVENTO ZERADO</span><p>Comece adicionando participantes e despesas.</p>';
}

// Eu ligo o botão de reset à função que pergunta antes de apagar.
$('#resetButton').addEventListener('click', resetEvent);

$('#eventType').addEventListener('change',()=>{const names={'Churrasco':'Churrasco de sábado','Restaurante':'Jantar com a galera','Viagem':'Viagem de fim de semana','Festa':'Festa do grupo','Personalizado':'Novo evento'};$('#eventName').value=names[$('#eventType').value];});

// Esta parte faz os elementos aparecerem suavemente quando entram na tela.
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(element=>observer.observe(element));
if(window.lucide)lucide.createIcons();
renderSummary();
