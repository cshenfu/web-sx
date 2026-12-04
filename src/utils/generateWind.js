// 幂律公式
function powerLaw(h, Vref, alpha, href) {
  return Vref * Math.pow(h / href, alpha);
}

// 根据已知多点数据拟合风切变指数 α
function fitAlpha(data, href) {
  console.log('data:', data);
  const X = [];
  const Y = [];

  const Vref = data.find(d => d.height === href).speed;

  data.forEach(d => {
    if (d.height !== href) {
      X.push(Math.log(d.height / href));
      Y.push(Math.log(d.speed / Vref));
    }
  });
  console.log(data, href, Vref, X, Y)

  // 只有一条或者两条数据
  if (data.length <= 2) {
    return 1 / 7;
  }

  // 最小二乘法回归 α
  const n = X.length;
  if (n === 0) return 0; // 没法拟合，直接返回0

  const meanX = X.reduce((a, b) => a + b, 0) / n;
  const meanY = Y.reduce((a, b) => a + b, 0) / n;

  let num = 0,
    den = 0;
  for (let i = 0; i < n; i++) {
    num += (X[i] - meanX) * (Y[i] - meanY);
    den += (X[i] - meanX) ** 2;
  }

  let alpha = den === 0 ? 0 : (num / den);
  
  console.log('alpha:', alpha);
  return alpha;
}

// 查找最近的已知风速
function nearestwindSpeed(data, h) {
  let nearest = data[0];
  let minDiff = Math.abs(h - data[0].height);
  for (let i = 1; i < data.length; i++) {
    const diff = Math.abs(h - data[i].height);
    if (diff < minDiff) {
      nearest = data[i];
      minDiff = diff;
    }
  }
  return nearest.speed;
}

// 主函数：生成100-200m风速
export function generateWindProfile(data) {
  // 按高度排序
  data.sort((a, b) => a.height - b.height);

  const href = data[0].height; // 参考高度 = 最低测点
  const Vref = data[0].speed;

  // 拟合 α
  const alpha = fitAlpha(data, href);

  const results = [];
  for (let h = 80; h <= 200; h += 5) {
    const existing = data.find(d => d.height === h);
    if (existing) {
      results.push({
        height: h,
        speed: existing.speed
      });
    } else {
      let v;
      if (alpha === 0) {
        // 当 α=0 时，用最近的已知风速
        v = nearestwindSpeed(data, h);
      } else {
        v = powerLaw(h, Vref, alpha, href);
      }
      results.push({
        height: h,
        speed: parseFloat(v.toFixed(3))
      });
    }
  }

  return {
    alpha: parseFloat(alpha.toFixed(4)),
    profile: results
  };
}