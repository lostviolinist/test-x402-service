# Test x402 Service

A minimal x402 service that supports the `direct-transfer` payment scheme, compatible with Crossmint smart wallets.

## 🎯 Purpose

This test service demonstrates the complete x402 payment flow with:
- 402 Payment Required responses
- Direct-transfer payment scheme
- On-chain transaction verification
- Success responses with transaction receipts

## 📋 Prerequisites

- Node.js (v18 or higher)
- Access to Base Sepolia RPC endpoint (included in code)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Service

```bash
npm start
```

The service will run on http://localhost:10000

### 3. Test the Service

**Check health:**
```bash
curl http://localhost:10000/health
```

**Make a request (without payment):**
```bash
curl -X POST http://localhost:10000/process \
  -H "Content-Type: application/json" \
  -d '{
    "message": {
      "messageId": "msg-123",
      "role": "user",
      "parts": [{"kind": "text", "text": "Hello!"}]
    }
  }'
```

This will return a 402 Payment Required response with payment requirements.

## 🔧 Configuration

The service is configured with:
- **Port:** 10000
- **Merchant Address:** 0xFd7e3F8679b0424e329Fafa91d1372263cD8d3F9
- **USDC Address:** 0x036CbD53842c5426634e7929541eC2318f3dCF7e (Base Sepolia)
- **Price:** 0.1 USDC (100000 in 6 decimals)
- **Network:** base-sepolia
- **Scheme:** direct-transfer

You can modify these values in `server.js` if needed.

## 📊 How It Works

### 1. Initial Request (No Payment)

When you send a request without payment, the service returns:

```json
{
  "success": false,
  "error": "Payment Required",
  "x402": {
    "accepts": [{
      "scheme": "direct-transfer",
      "network": "base-sepolia",
      "maxAmountRequired": "100000",
      "payTo": "0xFd7e3F8679b0424e329Fafa91d1372263cD8d3F9",
      "asset": "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
      "description": "Test x402 service - Echo message"
    }]
  }
}
```

### 2. Request with Payment

When you resubmit the request with payment proof:

```json
{
  "message": {
    "messageId": "msg-123",
    "role": "user",
    "parts": [{"kind": "text", "text": "Hello!"}],
    "metadata": {
      "x402.payment.payload": {
        "x402Version": 1,
        "scheme": "direct-transfer",
        "network": "base-sepolia",
        "payload": {
          "transaction": "0xYourTransactionHash",
          "payer": "0xYourWalletAddress",
          "asset": "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
          "payTo": "0xFd7e3F8679b0424e329Fafa91d1372263cD8d3F9",
          "value": "100000"
        }
      },
      "x402.payment.status": "payment-submitted"
    }
  }
}
```

The service will:
1. Verify the transaction exists on-chain
2. Check it hasn't been used before
3. Process your request
4. Return success response with transaction receipt

### 3. Success Response

```json
{
  "success": true,
  "task": {
    "status": {
      "state": "COMPLETED",
      "message": {
        "text": "Echo: Hello! (Payment verified! Transaction: 0x...)",
        "metadata": {
          "x402.payment.status": "payment-completed",
          "x402.payment.receipts": [{
            "success": true,
            "transaction": "0x...",
            "explorerUrl": "https://sepolia.basescan.org/tx/0x..."
          }]
        }
      }
    }
  }
}
```

## 🧪 Testing with x402 Agent

This service is designed to work with the x402-starter-kit agent that has Crossmint wallet integration.

**Start the test service:**
```bash
npm start
```

**In another terminal, start the x402 agent:**
```bash
cd ../x402-starter-kit
npm start
```

**Trigger a payment from the agent:**
```bash
curl -X POST http://localhost:3000/proxy \
  -H "Content-Type: application/json" \
  -d '{"text": "Testing payment with Crossmint wallet!"}'
```

The agent will:
1. Call this test service
2. Receive 402 Payment Required
3. Execute USDC transfer from its Crossmint wallet
4. Resubmit request with payment proof
5. Receive success response with transaction hash

## 🔍 Verification

After a successful payment, you can verify the transaction on BaseScan:
```
https://sepolia.basescan.org/tx/0xYourTransactionHash
```

## 📝 Features

- ✅ Returns 402 Payment Required with direct-transfer scheme
- ✅ Verifies transactions on-chain using viem
- ✅ Prevents duplicate payment processing
- ✅ Returns transaction receipts with BaseScan links
- ✅ Simple echo service for testing
- ✅ Health check endpoint

## 🛠️ Customization

### Change the Price

Edit `server.js`:
```javascript
const PRICE_USDC = '100000'; // 0.1 USDC (6 decimals)
// Change to '50000' for 0.05 USDC, '200000' for 0.2 USDC, etc.
```

### Change the Merchant Address

Edit `server.js`:
```javascript
const MERCHANT_ADDRESS = '0xYourMerchantAddress';
```

### Change the Port

Edit `server.js`:
```javascript
const PORT = 10000;
// Change to any available port
```

### Add Custom Business Logic

Replace the echo logic in the `/process` endpoint:
```javascript
// Current: Echo service
const userText = message.parts?.[0]?.text || 'Hello!';
const responseText = `Echo: ${userText} (Payment verified! Transaction: ${txHash})`;

// Replace with your custom logic:
const result = await yourCustomService(message);
const responseText = result.output;
```

## 🔗 Endpoints

### POST /process
Main endpoint for processing requests with x402 payment protocol.

### GET /health
Health check endpoint that returns service status and configuration.

## 📦 Dependencies

- **express** - Web server framework
- **viem** - Ethereum library for on-chain verification

## 🎯 Use Cases

- Testing x402 payment flows
- Demonstrating Crossmint wallet integration
- Learning x402 protocol implementation
- Building custom paid APIs

## 🤝 Integration

This service can be used with any x402 client that supports the `direct-transfer` scheme, including:
- x402-starter-kit with Crossmint integration
- Custom x402 clients
- Other agent frameworks with x402 support

## 📝 Notes

- This is a test service for demonstration purposes
- Uses Base Sepolia testnet (no real money)
- Transactions are verified on-chain for authenticity
- Duplicate payments are prevented with in-memory tracking
- For production use, implement persistent storage for payment tracking

## 🎉 Success Criteria

You'll know it's working when:
1. ✅ Service starts on port 10000
2. ✅ Health check returns service info
3. ✅ Initial request returns 402 Payment Required
4. ✅ Paid request verifies transaction on-chain
5. ✅ Success response includes transaction hash and BaseScan link

Happy testing! 🚀
