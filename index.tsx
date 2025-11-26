import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App'; // 保留你的游戏主组件

const GyroscopeHandler = () => {
  const [isSensorEnabled, setIsSensorEnabled] = useState(false); // 标记传感器是否已授权

  // 核心：触发iOS系统级运动权限授权
  const requestSystemSensorPermission = async () => {
    if (!window.DeviceMotionEvent) {
      alert("当前设备不支持陀螺仪功能");
      return;
    }

    try {
      // 触发iOS原生权限弹窗（必须在用户点击回调中调用）
      const permission = await DeviceMotionEvent.requestPermission();
      
      if (permission === 'granted') {
        setIsSensorEnabled(true); // 更新状态，禁用按钮
        initSensorListener(); // 授权成功后，初始化传感器监听
        window.dispatchEvent(new CustomEvent('sensorEnabled')); // 通知游戏：传感器已启用（解锁底部按钮）
        alert("陀螺仪授权成功！晃动手机即可触发功能～"); // 仅提示一次
      } else {
        alert("请在系统设置中开启运动权限后重试");
      }
    } catch (err) {
      console.error("权限请求失败:", err);
      alert("权限请求失败，请刷新页面重试");
    }
  };

  // 初始化陀螺仪监听（仅授权后执行，无重复弹窗）
  const initSensorListener = () => {
    let hasTriggeredFirstTip = false; // 标记是否已弹过首次触发提示

    window.addEventListener('devicemotion', (e) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return; // 防止无数据时报错

      // 打印陀螺仪实时数据（可选，方便调试，可删除）
      console.log("陀螺仪数据 | X:", acc.x.toFixed(2), "Y:", acc.y.toFixed(2), "Z:", acc.z.toFixed(2));

      // 晃动幅度阈值（15可调整，值越小灵敏度越高）
      const shakeThreshold = 15;
      const isShaking = Math.abs(acc.x) > shakeThreshold || Math.abs(acc.y) > shakeThreshold || Math.abs(acc.z) > shakeThreshold;

      // 仅首次晃动弹提示，后续不再弹
      if (isShaking && !hasTriggeredFirstTip) {
        alert("陀螺仪已触发！游戏功能已解锁～");
        hasTriggeredFirstTip = true;
      }

      // 👉 这里可添加游戏核心逻辑（比如控制队伍拉力、角色移动等）
      // 示例：将陀螺仪数据传递给游戏（根据实际需求修改）
      // window.dispatchEvent(new CustomEvent('gyroData', { detail: { x: acc.x, y: acc.y, z: acc.z } }));
    });
  };

  return (
    <div style={{ 
      position: 'fixed', 
      top: '20px', 
      left: '50%', 
      transform: 'translateX(-50%)',
      zIndex: 9999 // 确保按钮在游戏页面上方显示
    }}>
      <button 
        onClick={requestSystemSensorPermission}
        disabled={isSensorEnabled}
        style={{ 
          padding: '12px 24px', 
          fontSize: '18px', 
          backgroundColor: isSensorEnabled ? '#999' : '#1890ff',
          color: '#fff',
          border: 'none',
          borderRadius: '8px',
          cursor: isSensorEnabled ? 'not-allowed' : 'pointer'
        }}
      >
        {isSensorEnabled ? "陀螺仪已启用 ✅" : "点击启用陀螺仪（系统授权）"}
      </button>
    </div>
  );
};

// 渲染根组件（保持与你项目原逻辑一致）
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
    <GyroscopeHandler />
  </React.StrictMode>
);