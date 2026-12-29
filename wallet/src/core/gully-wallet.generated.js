// Generated from the hosted Wallet SDK (https://oriden.xyz/wallet.js). Do not edit.
/*! Wallet SDK: one account + one wallet in every app. https://oriden.xyz/wallet.js (MIT)
 * EIP-1193 provider (window.gully), EIP-6963 announcement (rdns xyz.gullyid.wallet), approvals in an Oriden popup (the passkey domain).
 * Solana (1.4.0): GullyWallet.solana, a Wallet Standard wallet (registered only when the app asks).
 * 1.5.0: live chains only (no closed network is offered); with no chain picked the provider starts on Base.
 * 1.6.0: Ethereum (chain 1) in the chain list: payments only (USDC, USDT), the account pays its own gas in ETH. The names
 *   people read (EIP-6963 name, messages, sign-in button, Solana wallet) come from the server's registry config; rdns,
 *   window.gully, window.GullyWallet, isGullyWallet and isGully are unchanged for apps that match on them.
 * Plain ES2020, no dependencies. Contract: docs/wallet-sdk.md. */
function gullyWalletFactory(root, CFG) {
  'use strict';
  var VERSION = '1.6.0';
  var ISSUER = String(CFG.issuer).replace(/\/$/, '');
  var ISS_ORIGIN = new URL(ISSUER).origin;
  var CHAINS = CFG.chains || [];
  var STORE = 'gully-wallet:v1';
  // rdns, window.gully, isGullyWallet and isGully stay as they are: apps match on them (silent compatibility values)
  var RDNS = 'xyz.gullyid.wallet';
  // 1.6.0: the names people read come from the Gully Labs registry (the server passes them in CFG, never typed here)
  var PRODUCT = String(CFG.productName || 'Wallet');
  var WALLET = String(CFG.walletName || PRODUCT);
  /** read-only JSON-RPC the provider forwards to the chain's public RPC */
  var READ = /^(eth_(blockNumber|call|chainId|estimateGas|feeHistory|gasPrice|getBalance|getBlockByHash|getBlockByNumber|getBlockReceipts|getBlockTransactionCountByHash|getBlockTransactionCountByNumber|getCode|getFilterChanges|getFilterLogs|getLogs|getProof|getStorageAt|getTransactionByBlockHashAndIndex|getTransactionByBlockNumberAndIndex|getTransactionByHash|getTransactionCount|getTransactionReceipt|getUncleCountByBlockHash|getUncleCountByBlockNumber|maxPriorityFeePerGas|newBlockFilter|newFilter|syncing|uninstallFilter|sendRawTransaction)|net_version|net_listening|web3_clientVersion)$/;

  function rpcError(code, message, data) { var e = new Error(message); e.code = code; if (data !== undefined) e.data = data; return e; }
  function hexChain(id) { return '0x' + Number(id).toString(16); }
  function chainById(id) { for (var i = 0; i < CHAINS.length; i++) if (CHAINS[i].id === Number(id)) return CHAINS[i]; return null; }
  function load() { try { var v = JSON.parse(root.localStorage.getItem(STORE) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
  function save(v) { try { if (v) root.localStorage.setItem(STORE, JSON.stringify(v)); else root.localStorage.removeItem(STORE); } catch (e) { /* private mode */ } }
  function sameAddr(a, b) { return typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase(); }
  function isAddr(a) { return typeof a === 'string' && /^0x[0-9a-fA-F]{40}$/.test(a); }
  function isUuid(v) { return typeof v === 'string' && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(v); }
  /** this app's one-tap key share (security review 2026-10, M-3): 32 random bytes kept on THIS origin and sent only to
   * the Oriden window (postMessage targetOrigin). Oriden wraps this app's one-tap key with it, so script on
   * the Oriden window alone can not use the key. Losing it (cleared storage) just means one passkey approval to renew. */
  var SHARE = 'gully-wallet:keyshare';
  function keyShare() {
    try {
      var v = root.localStorage.getItem(SHARE);
      if (v && /^[A-Za-z0-9_-]{43}$/.test(v)) return v;
      var a = new Uint8Array(32), s = ''; root.crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
      v = root.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      root.localStorage.setItem(SHARE, v);
      return v;
    } catch (e) { return null; /* private mode: the key stays device-wrapped */ }
  }
  function rand() { var a = new Uint8Array(12); root.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function fetchJson(url, o) {
    return root.fetch(url, Object.assign({ credentials: 'omit' }, o || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw rpcError(j.rpcCode || -32603, j.message || ('HTTP ' + r.status)); return j; });
    });
  }

  function Provider(opts) {
    opts = opts || {};
    var self = this;
    var listeners = {};
    var st = load() || {};
    // a chain saved by an older version that this one no longer lists (a closed network) is dropped here, so the app starts on a live chain
    var chainId = st.chainId && chainById(st.chainId) ? st.chainId : (opts.chainId && chainById(opts.chainId) ? opts.chainId : (CHAINS[0] && CHAINS[0].id));
    var app = { name: opts.appName || (root.document && root.document.title) || '', icon: opts.appIcon || null };
    var pending = null;
    var rpcId = 0;

    this.isGullyWallet = true;
    this.isGully = true;

    function emit(ev, arg) { (listeners[ev] || []).slice().forEach(function (f) { try { f(arg); } catch (e) { /* listener */ } }); }
    this.on = function (ev, f) { (listeners[ev] = listeners[ev] || []).push(f); return self; };
    this.addListener = this.on;
    this.once = function (ev, f) { var g = function (a) { self.removeListener(ev, g); f(a); }; return self.on(ev, g); };
    this.removeListener = function (ev, f) { listeners[ev] = (listeners[ev] || []).filter(function (x) { return x !== f; }); return self; };
    this.off = this.removeListener;
    this.removeAllListeners = function (ev) { if (ev) delete listeners[ev]; else listeners = {}; return self; };

    function address() { return st.address && isAddr(st.address) ? st.address : null; }
    function setState(next) {
      var before = address();
      st = next || {};
      if (st.address) st.chainId = chainId;
      save(st.address ? st : null);
      if (!sameAddr(before, address()) || (before && !address())) emit('accountsChanged', address() ? [address()] : []);
    }
    this.state = function () { return { address: address(), chainId: chainId, profile: st.profile || null, connected: !!address() }; };
    this.configure = function (o) { if (o && o.appName) app.name = String(o.appName); if (o && o.appIcon) app.icon = String(o.appIcon); };

    // ---------- the approval window ----------
    function popup(method, params) {
      if (pending) return Promise.reject(rpcError(-32002, 'A ' + WALLET + ' request is already open. Finish it first.'));
      var w = 420, h = 680;
      var left = Math.max(0, ((root.screen && root.screen.width) || w) / 2 - w / 2), top = Math.max(0, ((root.screen && root.screen.height) || h) / 2 - h / 2);
      // opened synchronously inside request(): browsers allow it during the user's click
      var win = root.open(ISSUER + '/wallet/popup', 'gully-wallet-' + rand(), 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top);
      if (!win) return Promise.reject(rpcError(4001, 'The ' + WALLET + ' window was blocked. Allow pop-ups for this site and try again.'));
      var id = rand();
      return new Promise(function (resolve, reject) {
        var finished = false;
        pending = { id: id, win: win };
        function finish(err, result) {
          if (finished) return; finished = true; pending = null;
          root.removeEventListener('message', onMsg);
          clearInterval(timer);
          if (err) reject(err); else resolve(result);
        }
        function onMsg(ev) {
          if (ev.origin !== ISS_ORIGIN || ev.source !== win) return;
          var d = ev.data;
          if (!d || typeof d !== 'object') return;
          // (re)send on every "ready": the window may have gone through sign-in and come back
          if (d.type === 'gully-wallet:ready') { win.postMessage({ type: 'gully-wallet:request', id: id, method: method, params: params, app: app, chainId: chainId, share: keyShare() }, ISS_ORIGIN); return; }
          if (d.type !== 'gully-wallet:response' || d.id !== id) return;
          // error.data (1.2.0): { reason, ... } from the approval window, e.g. reason 'gas_needed' with chainId, native, feeWei, balanceWei
          if (d.error) finish(rpcError(Number(d.error.code) || -32603, String(d.error.message || 'Request failed.'), d.error.data && typeof d.error.data === 'object' ? d.error.data : undefined));
          else finish(null, d.result);
        }
        root.addEventListener('message', onMsg);
        var timer = setInterval(function () { var c = false; try { c = win.closed; } catch (e) { c = false; } if (c) finish(rpcError(4001, 'The user closed the ' + WALLET + ' window.')); }, 500);
      });
    }
    this._pending = function () { return pending; };
    this._popup = popup;

    // ---------- reads ----------
    function rpc(method, params, onChain) {
      var c = chainById(onChain || chainId);
      if (!c) return Promise.reject(rpcError(4901, WALLET + ' is not on a supported chain.'));
      return root.fetch(c.rpcUrl, { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method: method, params: params || [] }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j.error) throw rpcError(j.error.code || -32603, j.error.message || 'RPC error', j.error.data); return j.result; });
    }
    this._rpc = rpc;

    function requireAccount(from) {
      var a = address();
      if (!a) throw rpcError(4100, 'Connect ' + WALLET + ' first (eth_requestAccounts).');
      if (from && !sameAddr(from, a)) throw rpcError(4100, WALLET + ' can only act for ' + a + '.');
      return a;
    }

    /** move the provider to another chain of the embedded list (emits chainChanged) */
    function switchTo(want) {
      if (want === chainId) return;
      chainId = want;
      if (address()) setState(Object.assign({}, st));
      emit('chainChanged', hexChain(chainId));
    }

    function connected(r) {
      setState({ address: r.accounts[0], token: r.token, profile: r.profile || null });
      return [address()];
    }

    function callsStatus(id) {
      return fetchJson(ISSUER + '/v1/wallet/calls/' + encodeURIComponent(id)).then(function (s) {
        var out = { version: '2.0.0', id: s.id, chainId: hexChain(s.chainId), atomic: true, status: s.status === 'success' ? 200 : s.status === 'failed' ? 500 : 100, receipts: [] };
        if (!s.txHash) return out;
        return rpc('eth_getTransactionReceipt', [s.txHash], s.chainId).then(function (rc) {
          if (rc) out.receipts = [{ logs: rc.logs || [], status: s.status === 'success' ? '0x1' : '0x0', blockHash: rc.blockHash, blockNumber: rc.blockNumber, gasUsed: rc.gasUsed, transactionHash: rc.transactionHash }];
          return out;
        }, function () { return out; });
      });
    }

    // ---------- EIP-1193 ----------
    this.request = function (args) {
      try {
        if (!args || typeof args !== 'object' || typeof args.method !== 'string') return Promise.reject(rpcError(-32600, 'request() needs { method, params }.'));
        var m = args.method, p = Array.isArray(args.params) ? args.params : args.params === undefined ? [] : [args.params];
        switch (m) {
          case 'eth_chainId':
            return Promise.resolve(hexChain(chainId));
          case 'net_version':
            return Promise.resolve(String(chainId));
          case 'eth_accounts':
            return Promise.resolve(address() ? [address()] : []);
          case 'eth_coinbase':
            return Promise.resolve(address());
          case 'eth_requestAccounts':
            if (address()) return Promise.resolve([address()]);
            return popup('eth_requestAccounts', []).then(connected);
          case 'wallet_requestPermissions':
            return popup('wallet_requestPermissions', p).then(connected).then(function () { return [{ parentCapability: 'eth_accounts', invoker: root.location ? root.location.origin : '', caveats: [] }]; });
          case 'wallet_getPermissions':
            return Promise.resolve(address() ? [{ parentCapability: 'eth_accounts', invoker: root.location ? root.location.origin : '', caveats: [{ type: 'restrictReturnedAccounts', value: [address()] }] }] : []);
          case 'wallet_revokePermissions':
            return self.disconnect().then(function () { return null; });
          case 'wallet_switchEthereumChain': {
            var want = p[0] && p[0].chainId ? parseInt(p[0].chainId, 16) : NaN;
            if (!chainById(want)) return Promise.reject(rpcError(4902, WALLET + ' does not support chain ' + (p[0] && p[0].chainId) + '.'));
            switchTo(want);
            return Promise.resolve(null);
          }
          case 'wallet_addEthereumChain': {
            var add = p[0] && p[0].chainId ? parseInt(p[0].chainId, 16) : NaN;
            return chainById(add) ? Promise.resolve(null) : Promise.reject(rpcError(4200, WALLET + ' only supports the chains this app lists.'));
          }
          case 'wallet_getCapabilities': {
            var caps = {};
            // a payment mainnet (payOnly): the account pays its own gas, and only a Gully Pay checkout payment is approved there
            CHAINS.forEach(function (c) { caps[hexChain(c.id)] = { paymasterService: { supported: !c.payOnly }, atomicBatch: { supported: true }, atomic: { status: 'supported' } }; });
            var only = Array.isArray(p[1]) ? p[1].map(function (x) { return hexChain(parseInt(x, 16)); }) : null;
            if (only) Object.keys(caps).forEach(function (k) { if (only.indexOf(k) < 0) delete caps[k]; });
            return Promise.resolve(caps);
          }
          case 'personal_sign': {
            var msg = p[0], who = p[1];
            if (isAddr(msg) && !isAddr(who)) { var t = msg; msg = who; who = t; } // [address, message] order some libraries send
            requireAccount(who);
            return popup('personal_sign', [msg, address()]);
          }
          case 'eth_signTypedData_v4': {
            requireAccount(p[0]);
            var td = typeof p[1] === 'string' ? p[1] : JSON.stringify(p[1]);
            return popup('eth_signTypedData_v4', [address(), td]);
          }
          case 'gully_passkeyPublicKey':
            requireAccount();
            return popup('gully_passkeyPublicKey', [{}]);
          case 'gully_signChallenge': {
            requireAccount();
            var ch = p[0] || {};
            if (typeof ch.challenge !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(ch.challenge)) return Promise.reject(rpcError(-32602, 'gully_signChallenge needs challenge: 0x plus 32 bytes of hex.'));
            return popup('gully_signChallenge', [{ challenge: ch.challenge, credentialId: typeof ch.credentialId === 'string' ? ch.credentialId : undefined, label: typeof ch.label === 'string' ? ch.label.slice(0, 120) : '' }]);
          }
          case 'eth_sendTransaction': {
            var tx = p[0] || {};
            requireAccount(tx.from);
            if (!isAddr(tx.to)) return Promise.reject(rpcError(-32602, WALLET + ' cannot deploy contracts from eth_sendTransaction (missing "to").'));
            return popup('eth_sendTransaction', [{ to: tx.to, value: tx.value || '0x0', data: tx.data || tx.input || '0x' }]);
          }
          case 'wallet_sendCalls': {
            var b = p[0] || {};
            requireAccount(b.from);
            // a chainId from the embedded list that is not the current one: the provider switches to it for this call
            var callChain = b.chainId ? (typeof b.chainId === 'number' ? b.chainId : parseInt(b.chainId, 16)) : chainId;
            if (callChain !== chainId && !chainById(callChain)) return Promise.reject(rpcError(4901, 'Switch ' + WALLET + ' to chain ' + b.chainId + ' first.'));
            if (!Array.isArray(b.calls) || !b.calls.length) return Promise.reject(rpcError(-32602, 'wallet_sendCalls needs calls.'));
            for (var i = 0; i < b.calls.length; i++) if (!isAddr(b.calls[i].to)) return Promise.reject(rpcError(-32602, 'Every call needs a "to" address.'));
            // optional hint for the one-tap sheet wording ("Tip $1 to @maya"): capabilities.gully.intent = tip|send|unlock|renew|swap|action
            var gcap = b.capabilities && b.capabilities.gully && typeof b.capabilities.gully.intent === 'string' ? { gully: { intent: b.capabilities.gully.intent.slice(0, 12) } } : undefined;
            // capabilities.gullyPay = { sessionId, attemptId } (two UUIDs): the Gully Pay checkout attempt a mainnet payment is checked against
            var gp = b.capabilities && b.capabilities.gullyPay;
            if (gp && isUuid(gp.sessionId) && isUuid(gp.attemptId)) { gcap = gcap || {}; gcap.gullyPay = { sessionId: gp.sessionId, attemptId: gp.attemptId }; }
            switchTo(callChain);
            return popup('wallet_sendCalls', [{ chainId: hexChain(chainId), from: address(), calls: b.calls.map(function (c) { return { to: c.to, value: c.value || '0x0', data: c.data || '0x' }; }), capabilities: gcap }]);
          }
          case 'wallet_getCallsStatus':
            return callsStatus(p[0]);
          case 'wallet_showCallsStatus':
            return fetchJson(ISSUER + '/v1/wallet/calls/' + encodeURIComponent(p[0])).then(function (s) { var c = chainById(s.chainId); if (s.txHash && c && c.explorerUrl) root.open(c.explorerUrl + '/tx/' + s.txHash, '_blank', 'noopener'); return null; });
          case 'eth_sign':
          case 'eth_signTransaction':
          case 'eth_signTypedData':
          case 'eth_signTypedData_v3':
            return Promise.reject(rpcError(4200, m + ' is not supported by ' + WALLET + ' (use personal_sign or eth_signTypedData_v4).'));
          default:
            if (READ.test(m)) return rpc(m, p);
            return Promise.reject(rpcError(4200, WALLET + ' does not support ' + m + '.'));
        }
      } catch (e) {
        return Promise.reject(e && e.code ? e : rpcError(-32603, (e && e.message) || 'Request failed.'));
      }
    };
    // legacy
    this.enable = function () { return self.request({ method: 'eth_requestAccounts' }); };
    this.send = function (a, b) { if (typeof a === 'string') return self.request({ method: a, params: b }); return self.request(a); };
    this.sendAsync = function (payload, cb) { self.request(payload).then(function (r) { cb(null, { id: payload.id, jsonrpc: '2.0', result: r }); }, function (e) { cb(e, { id: payload.id, jsonrpc: '2.0', error: { code: e.code, message: e.message } }); }); };
    Object.defineProperty(this, 'chainId', { get: function () { return hexChain(chainId); } });
    Object.defineProperty(this, 'selectedAddress', { get: function () { return address(); } });
    this.isConnected = function () { return true; };

    this.disconnect = function () {
      var tok = st.token;
      setState(null);
      emit('disconnect', rpcError(4900, WALLET + ' disconnected.'));
      if (!tok) return Promise.resolve();
      return root.fetch(ISSUER + '/v1/wallet/connection/revoke', { method: 'POST', credentials: 'omit', headers: { authorization: 'Bearer ' + tok } }).then(function () {}, function () {});
    };

    /** re-checks a remembered connection (the user may have revoked it in Oriden) */
    this.refresh = function () {
      if (!st.token) return Promise.resolve(self.state());
      return root.fetch(ISSUER + '/v1/wallet/connection', { method: 'POST', credentials: 'omit', headers: { authorization: 'Bearer ' + st.token } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.connected) setState(null);
          else setState(Object.assign({}, st, { address: j.accounts[0], profile: j.profile || st.profile || null }));
          return self.state();
        }, function () { return self.state(); });
    };

    if (st.token) self.refresh();
    setTimeout(function () { emit('connect', { chainId: hexChain(chainId) }); }, 0);
  }

  var main = null;
  function provider(opts) { if (!main) main = new Provider(opts); else if (opts) main.configure(opts); return main; }

  var ERC20_BALANCE = '0x70a08231';
  function pad(a) { return '000000000000000000000000' + a.slice(2).toLowerCase(); }
  function units(hex, decimals) {
    var v = BigInt(hex && hex !== '0x' ? hex : '0x0'), base = BigInt(10) ** BigInt(decimals), whole = v / base, frac = (v % base).toString().padStart(decimals, '0');
    return Number(whole.toString() + '.' + frac);
  }

  // ---------- Solana (1.4.0): the Oriden Solana account, through Wallet Standard ----------
  // The key never comes here: every method opens the Oriden approval window, which shows the transaction in plain
  // words before the passkey tap. Nothing is registered unless the app calls GullyWallet.solana.register(), and
  // available() says whether the account is open at all (docs: docs.oriden.xyz/wallet-sdk#solana).
  var SOL_STORE = 'gully-wallet:solana:v1';
  var SOL_CHAINS = ['solana:mainnet'].concat(Array.isArray(CFG.solanaTestnets) ? CFG.solanaTestnets : []);
  var SOL_FEATURES = ['solana:signTransaction', 'solana:signAndSendTransaction'];
  // RouterHouse Wallet: on an https routerhouse.xyz page the same account is listed as "RouterHouse
  // Wallet" with the site's own favicon (RouterHouse kit favicon/favicon.svg, byte-identical: test/wallet-sdk-solana.test.ts).
  // A name only: the same Oriden account, the same approval window, the same checks.
  var SOL_THEMES = { routerhouse: { id: 'routerhouse', name: 'RouterHouse Wallet', host: /^(?:[a-z0-9-]+\.)?routerhouse\.xyz$/, icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0IiA+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTQiIGZpbGw9IiMwRjBFMEIiLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNGRUY0RTMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTggMzAgMzIgMTBsMjQgMjAiIHN0cm9rZS13aWR0aD0iOCIvPjxwYXRoIGQ9Ik0xNiA1MSAzMiAzM2wxNiAxOCIgc3Ryb2tlLXdpZHRoPSI2Ii8+PC9nPjxjaXJjbGUgY3g9IjE2IiBjeT0iNTEiIHI9IjciIGZpbGw9IiNGRUY0RTMiLz48Y2lyY2xlIGN4PSI0OCIgY3k9IjUxIiByPSI3IiBmaWxsPSIjRkVGNEUzIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMyIgcj0iOSIgZmlsbD0iI0ZENzcxNiIvPjwvc3ZnPgo=' } };
  function solTheme() {
    try { var l = root.location; return l && l.protocol === 'https:' && SOL_THEMES.routerhouse.host.test(String(l.hostname).toLowerCase()) ? SOL_THEMES.routerhouse : null; } catch (e) { return null; }
  }
  var B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  function b58dec(s) {
    var bytes = [0], i, j;
    for (i = 0; i < s.length; i++) {
      var v = B58.indexOf(s[i]);
      if (v < 0) throw rpcError(-32602, 'Not a Solana address.');
      var carry = v;
      for (j = 0; j < bytes.length; j++) { carry += bytes[j] * 58; bytes[j] = carry & 0xff; carry >>= 8; }
      while (carry) { bytes.push(carry & 0xff); carry >>= 8; }
    }
    for (i = 0; i < s.length && s[i] === '1'; i++) bytes.push(0);
    return new Uint8Array(bytes.reverse());
  }
  function toB64(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return root.btoa(s); }
  function fromB64(s) { var b = root.atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function solLoad() { try { var v = JSON.parse(root.localStorage.getItem(SOL_STORE) || 'null'); return v && typeof v.address === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v.address) ? v : null; } catch (e) { return null; } }
  function solSave(v) { try { if (v) root.localStorage.setItem(SOL_STORE, JSON.stringify(v)); else root.localStorage.removeItem(SOL_STORE); } catch (e) { /* private mode */ } }
  var solListeners = [];
  var solWallet = null, solRegistered = false;
  function solAccounts() {
    var st = solLoad();
    if (!st) return [];
    var chains = (st.chains || SOL_CHAINS).filter(function (c) { return SOL_CHAINS.indexOf(c) >= 0; });
    var th = solTheme();
    return [Object.freeze({ address: st.address, publicKey: b58dec(st.address), chains: chains, features: SOL_FEATURES.slice(), label: th ? th.name : PRODUCT })];
  }
  function solChanged() { var a = solAccounts(); solListeners.slice().forEach(function (f) { try { f({ accounts: a }); } catch (e) { /* listener */ } }); }
  function solTx(input) {
    var tx = input && input.transaction;
    if (typeof tx === 'string') tx = fromB64(tx);
    if (!tx || typeof tx.length !== 'number' || !tx.length || tx.length > 1232) throw rpcError(-32602, 'A Solana transaction (bytes or base64) is required.');
    var st = solLoad();
    if (!st) throw rpcError(4100, 'Connect your ' + PRODUCT + ' Solana account first.');
    if (input.account && input.account.address && input.account.address !== st.address) throw rpcError(4100, PRODUCT + ' can only sign for ' + st.address + '.');
    var chain = input.chain || 'solana:mainnet';
    if (SOL_CHAINS.indexOf(chain) < 0) throw rpcError(4901, PRODUCT + ' does not support ' + chain + '.');
    return { transaction: toB64(tx), chain: chain };
  }
  var sol = {
    chains: SOL_CHAINS,
    /** is the Oriden Solana account open? { enabled, chains, swap } (never rejects) */
    available: function () {
      return fetchJson(ISSUER + '/v1/wallet/solana/native/config').then(function (j) { return { enabled: !!j.enabled, chains: Array.isArray(j.clusters) ? j.clusters : [], swap: !!j.swap }; }, function () { return { enabled: false, chains: [], swap: false }; });
    },
    /** what the account is called on this page: "RouterHouse Wallet" on routerhouse.xyz, else "Oriden" */
    name: function () { var th = solTheme(); return th ? th.name : PRODUCT; },
    /** the Oriden page that creates the account (open it in a new tab for "Create a RouterHouse Wallet") */
    createUrl: function () {
      var th = solTheme(), u = ISSUER + '/wallet/solana';
      try { if (th) u += '?brand=' + th.id + '&return=' + encodeURIComponent(root.location.origin); } catch (e) { /* no location */ }
      return u;
    },
    /** the connected address (base58), or null */
    address: function () { var st = solLoad(); return st ? st.address : null; },
    /** opens the approval window when needed; resolves the address */
    connect: function (opts) {
      return provider()._popup('solana_connect', [{ ask: !!(opts && opts.ask) }]).then(function (r) {
        if (!r || typeof r.address !== 'string') throw rpcError(-32603, PRODUCT + ' did not return a Solana address.');
        solSave({ address: r.address, chains: Array.isArray(r.chains) ? r.chains : SOL_CHAINS });
        solChanged();
        return r.address;
      });
    },
    disconnect: function () { solSave(null); solChanged(); return Promise.resolve(); },
    /** { transaction: Uint8Array | base64, chain? } -> the signed transaction (Uint8Array). Only RouterHouse swaps are signed. */
    signTransaction: function (input) {
      try { var p = solTx(input); } catch (e) { return Promise.reject(e); }
      return provider()._popup('solana_signTransaction', [p]).then(function (r) { return fromB64(r.signedTransaction); });
    },
    /** { transaction, chain? } -> the transaction signature (base58); Oriden sends it */
    signAndSendTransaction: function (input) {
      try { var p = solTx(input); } catch (e) { return Promise.reject(e); }
      return provider()._popup('solana_signAndSendTransaction', [p]).then(function (r) { return r.signature; });
    },
    /** the Wallet Standard wallet object ("Oriden") */
    wallet: function () {
      if (solWallet) return solWallet;
      var one = function (args) { if (args.length !== 1) throw rpcError(-32602, PRODUCT + ' signs one transaction at a time.'); return args[0]; };
      var features = {
        'standard:connect': { version: '1.0.0', connect: function (input) { if (input && input.silent) return Promise.resolve({ accounts: solAccounts() }); return sol.connect().then(function () { return { accounts: solAccounts() }; }); } },
        'standard:disconnect': { version: '1.0.0', disconnect: function () { return sol.disconnect(); } },
        'standard:events': { version: '1.0.0', on: function (event, listener) { if (event !== 'change') return function () {}; solListeners.push(listener); return function () { solListeners = solListeners.filter(function (f) { return f !== listener; }); }; } },
        'solana:signTransaction': { version: '1.0.0', supportedTransactionVersions: ['legacy', 0], signTransaction: function () { try { var i = one(arguments); } catch (e) { return Promise.reject(e); } return sol.signTransaction(i).then(function (t) { return [{ signedTransaction: t }]; }); } },
        'solana:signAndSendTransaction': { version: '1.0.0', supportedTransactionVersions: ['legacy', 0], signAndSendTransaction: function () { try { var i = one(arguments); } catch (e) { return Promise.reject(e); } return sol.signAndSendTransaction(i).then(function (s) { return [{ signature: b58dec(s) }]; }); } },
      };
      var th = solTheme();
      solWallet = { version: '1.0.0', name: th ? th.name : PRODUCT, icon: th ? th.icon : CFG.icon, chains: SOL_CHAINS.slice(), features: features };
      Object.defineProperty(solWallet, 'accounts', { enumerable: true, get: solAccounts });
      return solWallet;
    },
    /** put "Oriden" in the app's Wallet Standard list (call it only when available().enabled) */
    register: function () {
      var w = sol.wallet();
      if (solRegistered || !root.dispatchEvent || typeof root.CustomEvent !== 'function') return w;
      solRegistered = true;
      var cb = function (reg) { try { reg.register(w); } catch (e) { /* app's registry */ } };
      try { root.dispatchEvent(new root.CustomEvent('wallet-standard:register-wallet', { detail: cb })); } catch (e) { /* no listener */ }
      if (root.addEventListener) root.addEventListener('wallet-standard:app-ready', function (ev) { if (ev && typeof ev.detail === 'object' && ev.detail) cb(ev.detail); });
      return w;
    },
  };

  var api = {
    version: VERSION,
    config: CFG,
    rdns: RDNS,
    chains: CHAINS,
    provider: provider,
    /** the Oriden Solana account (1.4.0): available(), register(), connect(), signTransaction(), signAndSendTransaction() */
    solana: sol,
    /** Connect (opens the popup when needed). Resolves the account list. */
    connect: function (opts) { return provider(opts).request({ method: 'eth_requestAccounts' }); },
    disconnect: function () { return provider().disconnect(); },
    /** the read-only connection token of this origin (gwc_...), or null: Oriden SDK 1.5 trades it for an app session (init({ sso: true })) */
    connectionToken: function () { var st = load(); return st && st.token && isAddr(st.address) ? st.token : null; },
    state: function () { return provider().state(); },
    /** The chain's own coin + its stablecoins for an address, from the public RPC. `native` (1.3.0): { symbol, amount } with the coin's real symbol (HYPE on Kinetiq Elysium); `eth` keeps the same number for older callers. */
    balances: function (address) {
      var p = provider(), a = address || p.state().address, c = chainById(p.state().chainId);
      if (!a || !c) return Promise.resolve(null);
      var stables = (c.stables || []);
      return Promise.all([p._rpc('eth_getBalance', [a, 'latest'])].concat(stables.map(function (t) { return p._rpc('eth_call', [{ to: t.address, data: ERC20_BALANCE + pad(a) }, 'latest']).catch(function () { return '0x0'; }); })))
        .then(function (r) {
          var out = { eth: units(r[0], 18), native: { symbol: c.native || 'ETH', amount: units(r[0], 18) }, stables: stables.map(function (t, i) { return { symbol: t.symbol, address: t.address, amount: units(r[i + 1], t.decimals) }; }) };
          out.stableUsd = out.stables.reduce(function (s, t) { return s + t.amount; }, 0);
          return out;
        });
    },
    /** Open Oriden (the wallet) in a new tab. */
    open: function (path) { var u = ISSUER + (typeof path === 'string' && /^\/(?![\/\\])/.test(path) ? path : '/'); root.open(u, '_blank', 'noopener'); return u; },
    receive: function () { return api.open('/?receive=1'); },
    /** Deep link to the swap screen, prefilled: { from, to, amount } (token addresses or 'ETH'). */
    swap: function (o) {
      o = o || {};
      var q = [];
      ['from', 'to', 'amount'].forEach(function (k) { if (o[k] !== undefined && o[k] !== null && o[k] !== '') q.push(k + '=' + encodeURIComponent(String(o[k]))); });
      var u = ISSUER + '/swap' + (q.length ? '?' + q.join('&') : '');
      root.open(u, '_blank', 'noopener');
      return u;
    },
    /** Send ETH ({ to, value: wei hex }) or a token ({ to, token, amount: base units as a decimal string }). */
    send: function (o) {
      var p = provider();
      if (!o || !isAddr(o.to)) return Promise.reject(rpcError(-32602, 'send() needs a "to" address.'));
      if (o.token) {
        if (!isAddr(o.token) || !/^\d+$/.test(String(o.amount))) return Promise.reject(rpcError(-32602, 'send() needs token + amount (base units).'));
        var data = '0xa9059cbb' + pad(o.to) + BigInt(o.amount).toString(16).padStart(64, '0');
        return p.request({ method: 'eth_sendTransaction', params: [{ to: o.token, data: data, value: '0x0' }] });
      }
      return p.request({ method: 'eth_sendTransaction', params: [{ to: o.to, value: o.value || '0x0' }] });
    },
    /** EIP-6963: tell every dapp's wallet list about Gully Wallet (also answers eip6963:requestProvider). */
    announce: function () {
      if (!root.dispatchEvent || typeof root.CustomEvent !== 'function') return;
      var detail = Object.freeze({ info: Object.freeze({ uuid: api._uuid, name: WALLET, icon: CFG.icon, rdns: RDNS }), provider: provider() });
      root.dispatchEvent(new root.CustomEvent('eip6963:announceProvider', { detail: detail }));
    },
    install: function () {
      if (api._installed) return api;
      api._installed = true;
      api._uuid = (root.crypto && root.crypto.randomUUID) ? root.crypto.randomUUID() : rand().slice(0, 8) + '-' + rand().slice(0, 4) + '-4' + rand().slice(0, 3) + '-a' + rand().slice(0, 3) + '-' + rand();
      // window.gully: the Gully provider; window.ethereum is left alone (EIP-6963 is how dapps find us)
      try { if (!root.gully) Object.defineProperty(root, 'gully', { value: provider(), configurable: true, enumerable: false, writable: false }); } catch (e) { /* frozen global */ }
      if (root.addEventListener) root.addEventListener('eip6963:requestProvider', function () { api.announce(); });
      api.announce();
      return api;
    },
  };
  return api;
}

export { gullyWalletFactory };
