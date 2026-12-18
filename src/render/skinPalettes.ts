import { AttachedBindMode, Group, Matrix4, Mesh, SkinnedMesh, type Object3D, type Skeleton } from 'three';

export class PoseGroup extends Group {
  held = false;
  revision = 0;
  rig?: Object3D;
  readonly skins: SkinnedMesh[] = [];
  private parentWorld = new Matrix4();

  override updateMatrixWorld(force?: boolean) {
    if (this.held && this.rig && this.revision && this.parent?.matrixWorld.equals(this.parentWorld)) {
      this.updateWorldMatrix(false,false);
      for (const child of this.children) if (child !== this.rig) child.updateMatrixWorld(true);
      for (const mesh of this.skins) mesh.updateWorldMatrix(true,false);
      return;
    }
    super.updateMatrixWorld(force);
    if (this.parent) this.parentWorld.copy(this.parent.matrixWorld);
    this.revision++;
  }
}

export function shareSkinPalettes(root: Object3D, owner?: PoseGroup) {
  const palettes: Skeleton[] = [];
  let attached = true;
  root.traverse(mesh => {
    if (mesh instanceof Mesh && (!(mesh instanceof SkinnedMesh) || mesh.bindMode !== AttachedBindMode)) attached = false;
    if (!(mesh instanceof SkinnedMesh)) return;
    owner?.skins.push(mesh);
    const skin = mesh.skeleton;
    if (!skin || skin.boneTexture || palettes.includes(skin)) return;
    const shared = palettes.find(candidate => candidate.bones.length === skin.bones.length &&
      candidate.bones.every((bone, index) => bone === skin.bones[index] &&
        candidate.boneInverses[index].equals(skin.boneInverses[index])));
    if (shared) {
      mesh.skeleton = shared;
      return;
    }
    palettes.push(skin);
    if (!owner) return;
    const update = skin.update;
    let uploaded = -1;
    skin.update = function () {
      if (owner.held && uploaded === owner.revision && this.boneTexture) return;
      update.call(this);
      uploaded = owner.revision;
    };
  });
  if (owner && attached && owner.skins.length) {
    owner.rig = root;
    owner.revision = 0;
  }
}
