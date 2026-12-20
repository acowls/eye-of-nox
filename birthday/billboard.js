// Orient the flat artwork towards the camera while keeping its feet on the
// disc. Camera-up keeps a 2D standee readable even when viewed from overhead.
if (window.AFRAME) {
  // The standee is a 2D cutout. Keep it in front of the disc so an overhead
  // view doesn't slice the figure in half as their planes visually intersect.
  AFRAME.registerComponent('render-in-front', {
    init() {
      this.applyOrder = () => {
        const mesh = this.el.getObject3D('mesh');
        if (mesh) mesh.renderOrder = 10;
      };
      this.el.addEventListener('object3dset', this.applyOrder);
      this.applyOrder();
    },
    remove() {
      this.el.removeEventListener('object3dset', this.applyOrder);
    }
  });

  AFRAME.registerComponent('face-camera', {
    init() {
      this.target = this.el.closest('[mindar-image-target]');
      this.cameraPosition = new AFRAME.THREE.Vector3();
      this.up = new AFRAME.THREE.Vector3();
      this.cameraQuaternion = new AFRAME.THREE.Quaternion();
    },
    tick() {
      const camera = this.el.sceneEl.camera;
      const object = this.el.object3D;
      if (!camera || !object.parent || !this.target || !this.target.object3D.visible) return;
      camera.getWorldPosition(this.cameraPosition);
      camera.getWorldQuaternion(this.cameraQuaternion);
      object.up.copy(this.up.set(0, 1, 0).applyQuaternion(this.cameraQuaternion));
      object.lookAt(this.cameraPosition);
    }
  });
}
