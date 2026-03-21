// 零依赖的测试API
export async function GET() {
  return new Response(JSON.stringify({
    status: 'ok',
    message: 'Zero-dependency test',
    time: new Date().toISOString()
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
}
