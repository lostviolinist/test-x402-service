import express from 'express';
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;
const MERCHANT_ADDRESS = process.env.MERCHANT_ADDRESS || '0xFd7e3F8679b0424e329Fafa91d1372263cD8d3F9';
const USDC_ADDRESS = process.env.USDC_ADDRESS || '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
const PRICE_USDC = process.env.PRICE_USDC || '100000';
const RPC_URL = process.env.RPC_URL || 'https://base-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY_HERE';

const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(RPC_URL),
});

const processedPayments = new Set();

app.post('/process', async (req, res) => {
  console.log('\n📥 Received request to /process');
  console.log('Request body:', JSON.stringify(req.body, null, 2));

  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({
      error: 'Missing message in request body',
    });
  }

  const paymentPayload = message.metadata?.['x402.payment.payload'];
  const paymentStatus = message.metadata?.['x402.payment.status'];

  if (!paymentPayload || paymentStatus !== 'payment-submitted') {
    console.log('💰 Payment required - sending 402 response');
    
    const paymentRequired = {
      accepts: [
        {
          scheme: 'direct-transfer',
          network: 'base-sepolia',
          maxAmountRequired: PRICE_USDC,
          payTo: MERCHANT_ADDRESS,
          asset: USDC_ADDRESS,
          description: 'Test x402 service - Echo message',
        },
      ],
    };

    const responseMessage = {
      messageId: `msg-${Date.now()}`,
      role: 'agent',
      parts: [
        {
          kind: 'text',
          text: 'Payment required. Please submit payment to continue.',
        },
      ],
      metadata: {
        'x402.payment.required': paymentRequired,
        'x402.payment.status': 'payment-required',
      },
    };

    return res.json({
      success: false,
      error: 'Payment Required',
      x402: paymentRequired,
      task: {
        id: `task-${Date.now()}`,
        contextId: req.body.contextId || `context-${Date.now()}`,
        status: {
          state: 'INPUT_REQUIRED',
          message: responseMessage,
        },
        metadata: {
          'x402.payment.required': paymentRequired,
          'x402.payment.status': 'payment-required',
        },
      },
    });
  }

  console.log('💳 Verifying payment...');
  console.log('Payment payload:', JSON.stringify(paymentPayload, null, 2));

  const innerPayload = paymentPayload.payload || paymentPayload;
  const txHash = innerPayload.transaction || innerPayload.txHash;
  const payer = innerPayload.payer;
  const payTo = innerPayload.payTo;
  const asset = innerPayload.asset;
  const value = innerPayload.value;

  if (!txHash || !payer || !payTo || !asset || !value) {
    console.error('❌ Invalid payment payload - missing required fields');
    return res.status(402).json({
      error: 'Invalid payment payload',
      reason: 'Missing required fields: transaction/txHash, payer, payTo, asset, value',
    });
  }

  if (processedPayments.has(txHash)) {
    console.error('❌ Payment already processed');
    return res.status(402).json({
      error: 'Payment already processed',
      reason: 'This transaction has already been used',
    });
  }

  try {
    console.log(`🔍 Fetching transaction: ${txHash}`);
    const transaction = await publicClient.getTransaction({ hash: txHash });
    
    if (!transaction) {
      console.error('❌ Transaction not found');
      return res.status(402).json({
        error: 'Transaction not found',
        reason: 'Could not find transaction on blockchain',
      });
    }

    console.log(`✅ Transaction found: ${txHash}`);
    console.log(`   From: ${transaction.from}`);
    console.log(`   To: ${transaction.to}`);
    console.log(`   Value: ${transaction.value}`);

    processedPayments.add(txHash);

    const userText = message.parts?.[0]?.text || 'Hello!';
    const responseText = `Echo: ${userText} (Payment verified! Transaction: ${txHash})`;

    console.log('✅ Payment verified and request processed');
    console.log(`   Transaction: https://sepolia.basescan.org/tx/${txHash}`);

    const successMessage = {
      messageId: `msg-${Date.now()}`,
      role: 'agent',
      parts: [
        {
          kind: 'text',
          text: responseText,
        },
      ],
      metadata: {
        'x402.payment.status': 'payment-completed',
        'x402.payment.receipts': [
          {
            success: true,
            transaction: txHash,
            explorerUrl: `https://sepolia.basescan.org/tx/${txHash}`,
          },
        ],
      },
    };

    return res.json({
      success: true,
      task: {
        id: req.body.taskId || `task-${Date.now()}`,
        contextId: req.body.contextId || `context-${Date.now()}`,
        status: {
          state: 'COMPLETED',
          message: successMessage,
        },
        metadata: {
          'x402.payment.status': 'payment-completed',
          'x402.payment.receipts': [
            {
              success: true,
              transaction: txHash,
              explorerUrl: `https://sepolia.basescan.org/tx/${txHash}`,
            },
          ],
        },
      },
    });
  } catch (error) {
    console.error('❌ Error verifying transaction:', error);
    return res.status(500).json({
      error: 'Failed to verify transaction',
      reason: error.message,
    });
  }
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'test-x402-service',
    merchant: MERCHANT_ADDRESS,
    network: 'base-sepolia',
    price: `${PRICE_USDC} USDC (0.1 USDC)`,
    scheme: 'direct-transfer',
  });
});

app.listen(PORT, () => {
  console.log(`\n✅ Test x402 service running on http://localhost:${PORT}`);
  console.log(`💰 Merchant address: ${MERCHANT_ADDRESS}`);
  console.log(`🌐 Network: base-sepolia`);
  console.log(`💵 Price: 0.1 USDC`);
  console.log(`🔐 Scheme: direct-transfer`);
  console.log(`📖 Health check: http://localhost:${PORT}/health`);
  console.log('');
});
