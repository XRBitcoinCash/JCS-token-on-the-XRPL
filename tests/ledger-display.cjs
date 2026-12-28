// Test only the public display adapter, using the production bundle offline.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const start=source.indexOf('  function matchesPublicLedger(');
const end=source.indexOf('  // A single fresh ledger',start);
assert(start>0 && end>start);
const matches=vm.runInNewContext('('+source.slice(start,end).trim()+')');
const ledger={index:123,hash:'F'.repeat(64),validated:true};
const pinned={ledger_index:123,ledger_hash:ledger.hash};
for(const method of ['book_offers','gateway_balances']) {
  test(method+' accepts an omitted flag only for the validated hash and index',()=>{
    assert(matches(method,pinned,ledger));
    assert(matches(method,{...pinned,validated:true},ledger));
    assert(!matches(method,pinned,null));
    assert(!matches(method,pinned,{...ledger,validated:false}));
    for(const patch of [{ledger_index:124},{ledger_hash:'A'.repeat(64)},{ledger_hash:undefined},{ledger_current_index:124},{validated:false},{validated:null},{validated:1}]) {
      assert(!matches(method,{...pinned,...patch},ledger));
    }
    assert(!matches(method,{...pinned,ledger_hash:'B'.repeat(64),validated:true},ledger));
  });
}
test('the header and pool still require explicit validation',()=>{
  for(const method of ['ledger','amm_info']){
    assert(!matches(method,pinned,ledger));
    assert(!matches(method,{...pinned,validated:false},ledger));
    assert(matches(method,{...pinned,validated:true},ledger));
  }
});
