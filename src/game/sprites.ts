import humanWalk1 from "@/assets/sprites/human-walk/walk-1.png";
import humanWalk2 from "@/assets/sprites/human-walk/walk-2.png";
import humanWalk3 from "@/assets/sprites/human-walk/walk-3.png";
import humanWalk4 from "@/assets/sprites/human-walk/walk-4.png";
import humanIdle1 from "@/assets/sprites/human-idle/idle-1.png";
import humanIdle2 from "@/assets/sprites/human-idle/idle-2.png";
import humanIdle3 from "@/assets/sprites/human-idle/idle-3.png";
import humanIdle4 from "@/assets/sprites/human-idle/idle-4.png";
import kaijuWalk1 from "@/assets/sprites/kaiju-walk/walk-1.png";
import kaijuWalk2 from "@/assets/sprites/kaiju-walk/walk-2.png";
import kaijuWalk3 from "@/assets/sprites/kaiju-walk/walk-3.png";
import kaijuWalk4 from "@/assets/sprites/kaiju-walk/walk-4.png";
import kaijuIdle1 from "@/assets/sprites/kaiju-idle/idle-1.png";
import kaijuIdle2 from "@/assets/sprites/kaiju-idle/idle-2.png";
import kaijuIdle3 from "@/assets/sprites/kaiju-idle/idle-3.png";
import kaijuIdle4 from "@/assets/sprites/kaiju-idle/idle-4.png";
import beam1 from "@/assets/sprites/beam/fx-1.png";
import beam2 from "@/assets/sprites/beam/fx-2.png";
import beam3 from "@/assets/sprites/beam/fx-3.png";
import beam4 from "@/assets/sprites/beam/fx-4.png";
import caveUrl from "@/assets/sprites/cave/single-1.png";
import fossilUrl from "@/assets/sprites/fossil/single-1.png";
import treeUrl from "@/assets/sprites/tree/single-1.png";
import robotUrl from "@/assets/sprites/robot/single-1.png";
import burnIdle1 from "@/assets/sprites/burn/idle-1.png";
import burnWalk1 from "@/assets/sprites/burn/walk-1.png";
import burnWalk2 from "@/assets/sprites/burn/walk-2.png";
import burnWalk3 from "@/assets/sprites/burn/walk-3.png";
import burnWalk4 from "@/assets/sprites/burn/walk-4.png";
import cloudUrl from "@/assets/sprites/cloud/single-1.png";
import wongIdle1 from "@/assets/sprites/wong/idle-1.png";
import wongWalk1 from "@/assets/sprites/wong/walk-1.png";
import wongWalk2 from "@/assets/sprites/wong/walk-2.png";
import wongWalk3 from "@/assets/sprites/wong/walk-3.png";
import wongWalk4 from "@/assets/sprites/wong/walk-4.png";
import oozeIdle1 from "@/assets/sprites/ooze/idle-1.png";
import notoIdle1 from "@/assets/sprites/noto/idle-1.png";
import notoWalk1 from "@/assets/sprites/noto/walk-1.png";
import notoWalk2 from "@/assets/sprites/noto/walk-2.png";
import notoWalk3 from "@/assets/sprites/noto/walk-3.png";
import notoWalk4 from "@/assets/sprites/noto/walk-4.png";

export const humanWalk = [humanWalk1, humanWalk2, humanWalk3, humanWalk4];
export const humanIdle = [humanIdle1, humanIdle2, humanIdle3, humanIdle4];
export const kaijuWalk = [kaijuWalk1, kaijuWalk2, kaijuWalk3, kaijuWalk4];
export const kaijuIdle = [kaijuIdle1, kaijuIdle2, kaijuIdle3, kaijuIdle4];
export const beamFrames = [beam1, beam2, beam3, beam4];
export const caveSprite = caveUrl;
export const fossilSprite = fossilUrl;
export const treeSprite = treeUrl;
export const robotSprite = robotUrl;
export const burnIdle = [burnIdle1];
export const burnWalk = [burnWalk1, burnWalk2, burnWalk3, burnWalk4];
export const cloudSprite = cloudUrl;
export const wongIdle = [wongIdle1];
export const wongWalk = [wongWalk1, wongWalk2, wongWalk3, wongWalk4];
export const oozeIdle = [oozeIdle1];
export const notoIdle = [notoIdle1];
export const notoWalk = [notoWalk1, notoWalk2, notoWalk3, notoWalk4];

const cache = new Map<string, HTMLImageElement>();

export function loadImage(src: string) {
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    cache.set(src, img);
  }
  return img;
}
