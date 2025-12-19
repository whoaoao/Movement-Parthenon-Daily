import { Aptos, AptosConfig, Network, Account, Ed25519PrivateKey, PrivateKey } from '@aptos-labs/ts-sdk';
import { readFileSync, existsSync } from 'fs';
import { ProxyAgent, request } from 'undici';
import readline from 'readline';

function parseWalletProxy() {
  const walletProxyFile = 'walletProxy';
  
  if (!existsSync(walletProxyFile)) {
    console.error(`❌ File ${walletProxyFile} not found`);
    console.error(`Create file ${walletProxyFile} with format: privatekey|ip:port:login:pass`);
    return null;
  }
  
  try {
    const content = readFileSync(walletProxyFile, 'utf8');
    const lines = content.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));
    
    const wallets = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const parts = line.split('|');
      
      if (parts.length !== 2) {
        console.warn(`⚠️ Skipped line ${i + 1}: invalid format (expected: privatekey|ip:port:login:pass)`);
        continue;
      }
      
      const [privateKey, proxy] = parts;
      const proxyParts = proxy.split(':');
      
      if (proxyParts.length !== 4) {
        console.warn(`⚠️ Skipped line ${i + 1}: invalid proxy format (expected: ip:port:login:pass)`);
        continue;
      }
      
      const [ip, port, login, password] = proxyParts;
      
      wallets.push({
        privateKey: privateKey.trim(),
        proxy: {
          ip,
          port: parseInt(port, 10),
          login,
          password
        }
      });
    }
    
    if (wallets.length === 0) {
      console.error(`❌ No valid entries found in file ${walletProxyFile}`);
      return null;
    }
    
    return wallets;
  } catch (error) {
    console.error(`❌ Error reading file ${walletProxyFile}:`, error.message);
    return null;
  }
}

function createAptosClientWithProxy(proxyConfig) {
  const mainnetEndpoint = 'https://mainnet.movementnetwork.xyz/v1';
  const proxyUrl = `http://${proxyConfig.login}:${proxyConfig.password}@${proxyConfig.ip}:${proxyConfig.port}`;
  const proxyAgent = new ProxyAgent(proxyUrl);
  
  const customFetch = async (url, options = {}) => {
    const urlObj = typeof url === 'string' ? new URL(url) : url;
    const undiciOptions = {
      method: options.method || 'GET',
      headers: options.headers || {},
      body: options.body,
      dispatcher: proxyAgent
    };
    
    const response = await request(urlObj, undiciOptions);
    const headers = new Headers();
    for (const [key, value] of Object.entries(response.headers)) {
      if (Array.isArray(value)) {
        value.forEach(v => headers.append(key, v));
      } else {
        headers.set(key, value);
      }
    }
    
    const body = await response.body.text();
    
    return new Response(body, {
      status: response.statusCode,
      statusText: response.statusText,
      headers: headers
    });
  };
  
  const aptosConfig = new AptosConfig({
    network: Network.CUSTOM,
    fullnode: mainnetEndpoint,
    clientConfig: {
      FETCH: customFetch
    }
  });

  return new Aptos(aptosConfig);
}

function formatBalance(balanceOctas) {
  const balance = Number(balanceOctas) / 1e8;
  return balance.toFixed(8).replace(/\.?0+$/, '');
}

async function executeWalletTasks(wallet, config, walletIndex, totalWallets) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`💰 Wallet ${walletIndex + 1}/${totalWallets}`);
  console.log(`${'='.repeat(60)}`);
  
  let privateKeyStr = wallet.privateKey.trim();
  const formattedKey = PrivateKey.formatPrivateKey(privateKeyStr, 'ed25519');
  const privateKey = new Ed25519PrivateKey(formattedKey);
  const account = Account.fromPrivateKey({ privateKey });
  
  console.log(`Address: ${account.accountAddress.toString()}`);
  console.log(`Proxy: ${wallet.proxy.ip}:${wallet.proxy.port}`);
  
  const aptos = createAptosClientWithProxy(wallet.proxy);
  console.log(`Connecting to Movement Network (mainnet) via proxy...`);
  
  let balance;
  try {
    balance = await aptos.getAccountAPTAmount({
      accountAddress: account.accountAddress
    });
    console.log(`Balance: ${formatBalance(balance)} APT (MOVE)`);
  } catch (error) {
    console.error(`❌ Error getting balance:`, error.message);
    return;
  }
  
  const tasks = [];
  
  if (config.mosaic?.enabled) {
    tasks.push({
      name: 'Mosaic',
      execute: async () => await executeMosaicSwaps(aptos, account, balance, config.mosaic)
    });
  }
  
  if (config.interest_protocol?.enabled) {
    tasks.push({
      name: 'Interest Protocol',
      execute: async () => await executeInterestProtocolClaims(aptos, account, config.interest_protocol)
    });
  }
  
  if (tasks.length === 0) {
    console.log(`⚠️ All operations are disabled in config.json for this wallet`);
    return;
  }
  
  const randomizeOrder = config.randomize_order === true;
  
  if (randomizeOrder && tasks.length > 1) {
    for (let i = tasks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
    }
    console.log(`\n🎲 Task order randomization enabled`);
    const taskNames = tasks.map(t => t.name).join(' → ');
    console.log(`📋 Execution order: ${taskNames}`);
  } else if (tasks.length > 1) {
    const taskNames = tasks.map(t => t.name).join(' → ');
    console.log(`\n📋 Execution order: ${taskNames}`);
  }
  
  if (tasks.length > 1) {
    const globalDelayConfig = config.global_delay_seconds || 10;
    const delayDisplay = Array.isArray(globalDelayConfig) 
      ? `${globalDelayConfig[0]}-${globalDelayConfig[1]} seconds (random)`
      : `${globalDelayConfig} seconds (fixed)`;
    console.log(`📊 Global delay between tasks: ${delayDisplay}`);
  }
  
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    
    try {
      await task.execute();
    } catch (error) {
      console.error(`❌ Error executing task ${task.name}:`, error.message);
    }
    
    if (i < tasks.length - 1) {
      const globalDelayConfig = config.global_delay_seconds || 10;
      const globalDelay = getRandomDelay(globalDelayConfig);
      console.log(`\n⏳ Waiting ${globalDelay} seconds before next task...`);
      await new Promise(resolve => setTimeout(resolve, globalDelay * 1000));
    }
  }
  
  console.log(`\n✅ All tasks for wallet ${walletIndex + 1} completed`);
}

async function getWalletBalance(wallet, walletIndex, totalWallets) {
  try {
    let privateKeyStr = wallet.privateKey.trim();
    const formattedKey = PrivateKey.formatPrivateKey(privateKeyStr, 'ed25519');
    const privateKey = new Ed25519PrivateKey(formattedKey);
    const account = Account.fromPrivateKey({ privateKey });
    const aptos = createAptosClientWithProxy(wallet.proxy);
  const balance = await aptos.getAccountAPTAmount({
    accountAddress: account.accountAddress
  });

    return {
      address: account.accountAddress.toString(),
      balance: balance,
      proxy: `${wallet.proxy.ip}:${wallet.proxy.port}`,
      success: true
    };
  } catch (error) {
    return {
      address: 'N/A',
      balance: null,
      proxy: `${wallet.proxy.ip}:${wallet.proxy.port}`,
      success: false,
      error: error.message
    };
  }
}

async function checkAllBalances() {
  console.log('\n' + '='.repeat(60));
  console.log('💰 CHECKING BALANCE OF ALL WALLETS');
  console.log('='.repeat(60));
  
  const wallets = parseWalletProxy();
  if (!wallets || wallets.length === 0) {
    return;
  }
  
  console.log(`\n📋 Found wallets: ${wallets.length}`);
  console.log('Checking balances...\n');
  
  const results = [];
  let totalBalance = 0;
  
  for (let i = 0; i < wallets.length; i++) {
    const wallet = wallets[i];
    console.log(`[${i + 1}/${wallets.length}] Checking wallet...`);
    
    const result = await getWalletBalance(wallet, i, wallets.length);
    results.push(result);
    
    if (result.success) {
      totalBalance += Number(result.balance);
      console.log(`✅ Address: ${result.address.substring(0, 10)}...${result.address.substring(result.address.length - 8)}`);
      console.log(`   Balance: ${formatBalance(result.balance)} MOVE`);
      console.log(`   Proxy: ${result.proxy}\n`);
    } else {
      console.log(`❌ Error: ${result.error}\n`);
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 BALANCE SUMMARY TABLE');
  console.log('='.repeat(60));
  console.log(`${'#'.padEnd(4)} ${'Address'.padEnd(44)} ${'Balance (MOVE)'.padEnd(15)} ${'Status'.padEnd(10)}`);
  console.log('-'.repeat(60));
  
  results.forEach((result, index) => {
    const addressShort = result.address.length > 44 
      ? result.address.substring(0, 20) + '...' + result.address.substring(result.address.length - 20)
      : result.address;
    
    const balanceStr = result.success ? formatBalance(result.balance) : 'Error';
    const statusStr = result.success ? '✅' : '❌';
    
    console.log(`${String(index + 1).padEnd(4)} ${addressShort.padEnd(44)} ${balanceStr.padEnd(15)} ${statusStr.padEnd(10)}`);
  });
  
  console.log('-'.repeat(60));
  console.log(`Total balance: ${formatBalance(totalBalance)} MOVE`);
  console.log('='.repeat(60) + '\n');
}

async function runTasks() {
  let config;
  try {
    const configFile = readFileSync('config.json', 'utf8');
    config = JSON.parse(configFile);
  } catch (error) {
    console.error('❌ Error reading config.json:', error.message);
    console.error('Create config.json file with correct structure');
    return;
  }
  
  const wallets = parseWalletProxy();
  if (!wallets || wallets.length === 0) {
    return;
  }
  
  console.log(`\n📋 Found wallets: ${wallets.length}`);
  console.log(`Starting task execution for all wallets...\n`);
  
  for (let i = 0; i < wallets.length; i++) {
    const wallet = wallets[i];
    
    try {
      await executeWalletTasks(wallet, config, i, wallets.length);
    } catch (error) {
      console.error(`\n❌ Critical error processing wallet ${i + 1}:`, error.message);
    }
    
    if (i < wallets.length - 1) {
      const walletDelayConfig = config.wallet_delay_seconds || [10, 30];
      const delayBetweenWallets = getRandomDelay(walletDelayConfig);
      const delayDisplay = Array.isArray(walletDelayConfig) 
        ? `${walletDelayConfig[0]}-${walletDelayConfig[1]} seconds (random)`
        : `${walletDelayConfig} seconds (fixed)`;
      
      console.log(`\n⏳ Waiting ${delayBetweenWallets} seconds before next wallet (${delayDisplay})...`);
      await new Promise(resolve => setTimeout(resolve, delayBetweenWallets * 1000));
    }
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ All tasks for all wallets completed!`);
  console.log(`${'='.repeat(60)}`);
}

function showMainMenu() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    const asciiArt = `
██╗    ██╗██╗  ██╗ ██████╗  █████╗ ███╗   ███╗██╗    ███████╗ ██████╗ ███████╗████████╗    
██║    ██║██║  ██║██╔═══██╗██╔══██╗████╗ ████║██║    ██╔════╝██╔═══██╗██╔════╝╚══██╔══╝    
██║ █╗ ██║███████║██║   ██║███████║██╔████╔██║██║    ███████╗██║   ██║█████╗     ██║       
██║███╗██║██╔══██║██║   ██║██╔══██║██║╚██╔╝██║██║    ╚════██║██║   ██║██╔══╝     ██║       
╚███╔███╔╝██║  ██║╚██████╔╝██║  ██║██║ ╚═╝ ██║██║    ███████║╚██████╔╝██║        ██║       
 ╚══╝╚══╝ ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝     ╚═╝╚═╝    ╚══════╝ ╚═════╝ ╚═╝        ╚═╝       
    `;
    
    console.log('\n' + '='.repeat(60));
    console.log(asciiArt);
    console.log('='.repeat(60));
    console.log('                 Movement Parthenon  Daily                   ');
    console.log('='.repeat(60));
    console.log('\nSelect an action:');
    console.log('  1. Check Balance - Check balance of all wallets');
    console.log('  2. Run Task - Run tasks from config.json');
    console.log('  0. Exit - Exit the application');
    console.log('');
    
    const askQuestion = () => {
      rl.question('Enter number (0, 1 or 2): ', (answer) => {
        const num = parseInt(answer.trim());
        if (num === 0) {
          rl.close();
          resolve('exit');
        } else if (num === 1) {
          rl.close();
          resolve('check_balance');
        } else if (num === 2) {
          rl.close();
          resolve('run_task');
        } else {
          console.log('❌ Invalid input. Please enter 0, 1 or 2.\n');
          askQuestion();
        }
      });
    };
    
    askQuestion();
  });
}

async function main() {
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalInfo = console.info;
  
  const filterSDKMessages = (args) => {
    const message = args.map(arg => 
      typeof arg === 'string' ? arg : JSON.stringify(arg)
    ).join(' ');
    
    return !message.includes('CUSTOM network') && 
           !message.includes('ChainId') &&
           !message.includes('AIP-80') && 
           !message.includes('formatPrivateKey') &&
           !message.includes('It is recommended that private keys');
  };
  
  console.log = (...args) => {
    if (filterSDKMessages(args)) {
      originalLog.apply(console, args);
    }
  };
  
  console.warn = (...args) => {
    if (filterSDKMessages(args)) {
      originalWarn.apply(console, args);
    }
  };
  
  console.info = (...args) => {
    if (filterSDKMessages(args)) {
      originalInfo.apply(console, args);
    }
  };
  
  try {
    while (true) {
      const action = await showMainMenu();
      
      if (action === 'exit') {
        console.log('\n👋 Goodbye!');
        break;
      } else if (action === 'check_balance') {
        await checkAllBalances();
      } else if (action === 'run_task') {
        await runTasks();
      }
    }
  } catch (error) {
    if (error.isTtyError) {
      console.error('❌ Error: Your terminal does not support interactive mode');
    } else {
      console.error('❌ Error:', error.message);
    }
  } finally {
    console.log = originalLog;
    console.warn = originalWarn;
    console.info = originalInfo;
  }
}

function getRandomDelay(delayConfig) {
  if (Array.isArray(delayConfig) && delayConfig.length === 2) {
    const [min, max] = delayConfig;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  return typeof delayConfig === 'number' ? delayConfig : delayConfig || 5;
}

async function executeWithRetry(action, actionName, retryCount, retryDelayConfig = [3, 5]) {
  let lastError = null;
  
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      await action();
      return { success: true };
    } catch (error) {
      lastError = error;
      
      if (attempt < retryCount) {
        const retryDelay = getRandomDelay(retryDelayConfig);
        console.log(`⚠️ Attempt ${attempt}/${retryCount} failed. Retrying in ${retryDelay} seconds...`);
        console.log(`   Error: ${error.message}`);
        await new Promise(resolve => setTimeout(resolve, retryDelay * 1000));
      } else {
        console.error(`❌ All ${retryCount} attempts failed for ${actionName}`);
        console.error(`   Last error: ${error.message}`);
      }
    }
  }
  
  return { success: false, error: lastError };
}

const DEX_CONFIGS = {
  mosaic: {
    name: 'Mosaic',
    router: '0x3f7399a0d3d646ce94ee0badf16c4c3f3c656fe3a5e142e83b5ebc011aa8b3d',
    module: 'router',
    function: 'swap',
    swapFunction: async (aptos, account, swapAmount, config) => {
      const NULL_TYPE = `${config.router}::router::Null`;
      const typeArguments = [
        '0x1::aptos_coin::AptosCoin',
        NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE,
        NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE, NULL_TYPE
      ];
      
      const partnerId = 'mosaic-ui-v2';
      const functionArguments = [
        account.accountAddress.toString(),
        true,
        [swapAmount.toString()],
        ['1', '11', '1', '0', '0', '1'],
        [],
        ['0x447721a30109c662dde9c73a0c2c9c9c459fb5e5a9c92f03c50fa69737f5d08d'],
        ['0xde6f37817c224ca856fb149710795be188bbcc5b5c1da910963c4dca6d42a7d6'],
        '0x0',
        '0',
        false,
        '3',
        '5',
        partnerId,
        JSON.stringify({
          amountInUsd: (Number(swapAmount) / 1e8 * 0.25).toFixed(18),
          amountOutUsd: (Number(swapAmount) / 1e8 * 0.25).toFixed(18),
          partnerId: partnerId
        })
      ];
      
      return {
        function: `${config.router}::${config.module}::${config.function}`,
        typeArguments,
        functionArguments
      };
    }
  },
  interest_protocol: {
    name: 'Interest Protocol',
    contract: '0xe0551538a69c20f71b8f6284d656f33ff45a68a6c20da2d626d0fe23b920427',
    module: 'lens',
    function: 'harvest_all',
    swapFunction: async (aptos, account, swapAmount, config) => {
      const typeArguments = [];
      const functionArguments = [
        [],
        [],
        account.accountAddress.toString()
      ];
      
      return {
        function: `${config.contract}::${config.module}::${config.function}`,
        typeArguments,
        functionArguments
      };
    }
  }
};

async function executeMosaicSwaps(aptos, account, totalBalance, mosaicConfig) {
  const swapPercent = mosaicConfig.swap_percent || 1;
  const swapCount = mosaicConfig.swap_count || 1;
  const delayConfig = mosaicConfig.delay_seconds || 5;
  const retryCount = mosaicConfig.retry_count || 1;
  
  const delayDisplay = Array.isArray(delayConfig) 
    ? `${delayConfig[0]}-${delayConfig[1]} seconds (random)`
    : `${delayConfig} seconds (fixed)`;
  
  console.log(`\n📊 Mosaic Configuration:`);
  console.log(`   - Enabled: ${mosaicConfig.enabled}`);
  console.log(`   - Swap percentage: ${swapPercent}%`);
  console.log(`   - Number of operations: ${swapCount}`);
  console.log(`   - Delay between operations: ${delayDisplay}`);
  console.log(`   - Retry attempts on error: ${retryCount}`);
  
  for (let i = 1; i <= swapCount; i++) {
    console.log(`\n🔄 Executing swap ${i}/${swapCount} on Mosaic...`);
    
    const result = await executeWithRetry(
      () => swapMoveToUsdt(aptos, account, totalBalance, 'mosaic', swapPercent),
      `swap ${i}/${swapCount}`,
      retryCount,
      [3, 5]
    );
    
    if (result.success) {
      if (i < swapCount) {
        const delaySeconds = getRandomDelay(delayConfig);
        console.log(`⏳ Waiting ${delaySeconds} seconds before next operation...`);
        await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
      }
    }
  }
  
  console.log(`\n✅ All ${swapCount} swap operations on Mosaic completed`);
}

async function executeInterestProtocolClaims(aptos, account, interestConfig) {
  const claimCount = interestConfig.claim_count || 1;
  const delayConfig = interestConfig.delay_seconds || 5;
  const retryCount = interestConfig.retry_count || 1;
  
  const delayDisplay = Array.isArray(delayConfig) 
    ? `${delayConfig[0]}-${delayConfig[1]} seconds (random)`
    : `${delayConfig} seconds (fixed)`;
  
  console.log(`\n📊 Interest Protocol Configuration:`);
  console.log(`   - Enabled: ${interestConfig.enabled}`);
  console.log(`   - Number of operations: ${claimCount}`);
  console.log(`   - Delay between operations: ${delayDisplay}`);
  console.log(`   - Retry attempts on error: ${retryCount}`);
  
  for (let i = 1; i <= claimCount; i++) {
    console.log(`\n🔄 Executing claim ${i}/${claimCount} on Interest Protocol...`);
    
    const result = await executeWithRetry(
      () => claimPoolRewards(aptos, account),
      `claim ${i}/${claimCount}`,
      retryCount,
      [3, 5]
    );
    
    if (result.success) {
      if (i < claimCount) {
        const delaySeconds = getRandomDelay(delayConfig);
        console.log(`⏳ Waiting ${delaySeconds} seconds before next operation...`);
        await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
      }
    }
  }
  
  console.log(`\n✅ All ${claimCount} claim operations on Interest Protocol completed`);
}

async function swapMoveToUsdt(aptos, account, totalBalance, dexName = 'mosaic', swapPercent = 1) {
  const MOVE_TOKEN_TYPE = '0x1::aptos_coin::AptosCoin';
  const USDT_TOKEN_ADDRESS = '0x447721a30109c662dde9c73a0c2c9c9c459fb5e5a9c92f03c50fa69737f5d08d';
  
  const dexConfig = DEX_CONFIGS[dexName.toLowerCase()];
  if (!dexConfig) {
    console.error(`\n❌ DEX "${dexName}" не найден в конфигурации`);
    console.error(`Доступные DEX: ${Object.keys(DEX_CONFIGS).join(', ')}`);
      console.error('Проверьте конфигурацию DEX в коде');
    return;
  }
  
  try {
    let swapAmount;
    
    if (dexName.toLowerCase() === 'interest_protocol') {
      swapAmount = 0n;
      console.log(`\n🔄 Starting claim pool rewards via ${dexConfig.name}...`);
      console.log(`Account address: ${account.accountAddress.toString()}`);
    } else {
      const percent = swapPercent / 100;
      swapAmount = BigInt(Math.floor(Number(totalBalance) * percent));
      
      if (swapAmount <= 0n) {
        console.log(`⚠️ Balance too low for swap (less than ${swapPercent}%)`);
        return;
      }
      
      console.log(`\n🔄 Starting swap ${swapPercent}% MOVE to USDT via ${dexConfig.name}...`);
      console.log(`Swap amount: ${swapAmount} octas (${Number(swapAmount) / 1e8} MOVE)`);
      console.log(`Input token: MOVE (${MOVE_TOKEN_TYPE})`);
      console.log(`Output token: USDT.e (${USDT_TOKEN_ADDRESS})`);
    }
    
    const contractAddress = dexConfig.contract || dexConfig.router;
    console.log(`${dexConfig.name} Contract: ${contractAddress}`);
    console.log(`Function: ${contractAddress}::${dexConfig.module}::${dexConfig.function}`);

    const swapParams = await dexConfig.swapFunction(aptos, account, swapAmount, dexConfig);

    const transaction = await aptos.transaction.build.simple({
      sender: account.accountAddress,
      data: {
        function: swapParams.function,
        typeArguments: swapParams.typeArguments,
        functionArguments: swapParams.functionArguments
      }
    });

    const senderAuthenticator = aptos.transaction.sign({
      signer: account,
      transaction
    });

    console.log('📤 Submitting transaction...');
    const pendingTxn = await aptos.transaction.submit.simple({
      transaction,
      senderAuthenticator
    });

    console.log(`✅ Transaction submitted! Hash: ${pendingTxn.hash}`);

    console.log('⏳ Waiting for confirmation...');
    const executedTxn = await aptos.waitForTransaction({
      transactionHash: pendingTxn.hash
    });

    console.log(`✅ Transaction confirmed!`);
    console.log(`Transaction hash: ${executedTxn.hash}`);
    console.log(`Gas used: ${executedTxn.gas_used}`);
    
    return executedTxn;

  } catch (error) {
    console.error('\n❌ Error executing swap:');
    console.error('Error type:', error.constructor.name);
    console.error('Message:', error.message);
    
    if (error.message.includes('INVALID_FUNCTION_NAME') || error.message.includes('ENTRY_FUNCTION_NOT_FOUND') || error.message.includes('INVALID_TYPE_ARGUMENT') || error.message.includes('Could not find entry function') || error.message.includes('Module not found') || error.message.includes('Type argument count mismatch')) {
      console.error('\n💡 Possible causes and solutions:');
      console.error(`\n1. Invalid module or function name for ${dexConfig.name}`);
      console.error('   Check DEX configuration in code');
      console.error('\n2. Invalid USDT token type');
      console.error('   Check USDT token address in configuration');
      console.error('\n3. Check contract on explorer to verify correct names:');
      console.error(`   https://explorer.movementnetwork.xyz/account/${dexConfig.router}`);
      console.error('   Find "Modules" section to see available modules');
      console.error(`\n4. Also check ${dexConfig.name} documentation:`);
      if (dexName === 'mosaic') {
        console.error('   https://app.mosaic.ag/');
      } else if (dexName === 'interest_protocol') {
        console.error('   https://movement.interestprotocol.com/');
      }
    }
    throw error;
  }
}

async function claimPoolRewards(aptos, account) {
  const dexConfig = DEX_CONFIGS['interest_protocol'];
  
  console.log(`\n🔄 Starting claim pool rewards via ${dexConfig.name}...`);
  console.log(`Account address: ${account.accountAddress.toString()}`);
  
  const contractAddress = dexConfig.contract || dexConfig.router;
  console.log(`${dexConfig.name} Contract: ${contractAddress}`);
  console.log(`Function: ${contractAddress}::${dexConfig.module}::${dexConfig.function}`);

  try {
    const swapParams = await dexConfig.swapFunction(aptos, account, 0n, dexConfig);
    const transaction = await aptos.transaction.build.simple({
      sender: account.accountAddress,
      data: {
        function: swapParams.function,
        typeArguments: swapParams.typeArguments,
        functionArguments: swapParams.functionArguments
      }
    });

    const senderAuthenticator = aptos.transaction.sign({
      signer: account,
      transaction
    });

    console.log('📤 Submitting transaction...');
    const pendingTxn = await aptos.transaction.submit.simple({
      transaction,
      senderAuthenticator
    });

    console.log(`✅ Transaction submitted! Hash: ${pendingTxn.hash}`);

    console.log('⏳ Waiting for confirmation...');
    const executedTxn = await aptos.waitForTransaction({
      transactionHash: pendingTxn.hash
    });

    console.log(`✅ Transaction confirmed!`);
    console.log(`Transaction hash: ${executedTxn.hash}`);
    console.log(`Gas used: ${executedTxn.gas_used}`);
    
    return executedTxn;

  } catch (error) {
    console.error('\n❌ Error executing claim:');
    console.error('Error type:', error.constructor.name);
    console.error('Message:', error.message);
    
    if (error.message.includes('INVALID_FUNCTION_NAME') || error.message.includes('ENTRY_FUNCTION_NOT_FOUND') || error.message.includes('Could not find entry function') || error.message.includes('Module not found')) {
      console.error('\n💡 Possible causes and solutions:');
      console.error('1. Invalid module or function name for Interest Protocol');
      console.error('   Check configuration in code');
      console.error(`2. Check contract on explorer:`);
      console.error(`   https://explorer.movementnetwork.xyz/account/${dexConfig.contract}`);
    }
    throw error;
  }
}

main().catch(console.error);

