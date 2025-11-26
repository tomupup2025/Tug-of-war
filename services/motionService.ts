type MotionHandler = (acceleration: number) => void;

class MotionService {
  private listener: ((event: DeviceMotionEvent) => void) | null = null;
  private lastX: number | null = null;
  private lastY: number | null = null;
  private lastZ: number | null = null;
  private lastUpdate: number = 0;

  public async requestPermission(): Promise<'granted' | 'denied' | 'error'> {
    // 1. Check if DeviceMotionEvent exists
    if (typeof DeviceMotionEvent === 'undefined') {
      return 'granted'; // Desktop or non-sensor device, assume allow so game flows
    }

    // 2. Check for iOS 13+ permission method
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceMotionEvent as any).requestPermission();
        return permissionState === 'granted' ? 'granted' : 'denied';
      } catch (error) {
        console.error('Permission request failed', error);
        return 'error';
      }
    }

    // 3. Non-iOS mobile devices (Android) usually imply permission or handle via browser settings
    return 'granted';
  }

  public startListening(onShake: MotionHandler, threshold: number, cooldown: number) {
    if (this.listener) return;

    this.listener = (event: DeviceMotionEvent) => {
      const current = event.accelerationIncludingGravity;
      if (!current) return;

      const currentTime = Date.now();
      if ((currentTime - this.lastUpdate) > 100) {
        const diffTime = currentTime - this.lastUpdate;
        this.lastUpdate = currentTime;

        const x = current.x || 0;
        const y = current.y || 0;
        const z = current.z || 0;

        if (this.lastX !== null && this.lastY !== null && this.lastZ !== null) {
          const deltaX = x - this.lastX;
          const deltaY = y - this.lastY;
          const deltaZ = z - this.lastZ;

          // Simple shake calculation
          const speed = Math.abs(deltaX + deltaY + deltaZ) / diffTime * 10000;

          if (speed > threshold) {
             const intensity = Math.min(speed / threshold, 5); 
             onShake(intensity);
          }
        }

        this.lastX = x;
        this.lastY = y;
        this.lastZ = z;
      }
    };

    window.addEventListener('devicemotion', this.listener);
  }

  public stopListening() {
    if (this.listener) {
      window.removeEventListener('devicemotion', this.listener);
      this.listener = null;
      this.lastX = null;
      this.lastY = null;
      this.lastZ = null;
    }
  }
}

export const motionService = new MotionService();