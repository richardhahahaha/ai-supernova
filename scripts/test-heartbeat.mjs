// 测试心跳API调用
const CRON_SECRET = 'ai-supernova-cron-2026';

console.log('Testing heartbeat API...');
console.log('Using secret:', CRON_SECRET);

try {
  const response = await fetch('http://8.152.99.22:3101/api/ops/heartbeat', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CRON_SECRET}`,
      'Content-Type': 'application/json'
    }
  });

  console.log('Response status:', response.status);
  console.log('Response headers:', Object.fromEntries(response.headers.entries()));

  const text = await response.text();
  console.log('Response body:', text.substring(0, 500));

  if (response.ok) {
    const json = JSON.parse(text);
    console.log('\n✅ Heartbeat succeeded!');
    console.log('Result:', JSON.stringify(json, null, 2));
  } else {
    console.log('\n❌ Heartbeat failed');
  }
} catch (error) {
  console.error('❌ Error:', error);
}
