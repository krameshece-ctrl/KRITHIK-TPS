
/* ==========================================
   KRITHIK'S TPS WAR GAME
   FILE 5: src/characters.js
   CHARACTER MANAGEMENT SYSTEM
   ========================================== */

import * as THREE from "three";
import { GAME_CONFIG, TEAM_COLORS } from "./config.js";
import { assets } from "./assets.js";

// ==========================================
// CHARACTER MANAGER
// ==========================================

class CharacterManager {

  constructor() {
    this.lobbyCharacters = [];
    this.combatCharacters = [];
    this.player = null;

    this.clock = new THREE.Clock();
  }

  // ========================================
  // CREATE A BASIC HUMANOID CHARACTER
  // Used until a detailed external model loads
  // ========================================

  createBasicCharacter(options = {}) {

    const {
      name = "Soldier",
      team = "blue",
      isPlayer = false,
      skinColor = 0xb98260,
      uniformColor = null
    } = options;

    const group = new THREE.Group();

    group.name = name;

    const teamColor = team === "red"
      ? TEAM_COLORS.RED
      : TEAM_COLORS.BLUE;

    const clothesColor = uniformColor || teamColor;

    const skinMaterial = new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.85
    });

    const uniformMaterial = new THREE.MeshStandardMaterial({
      color: clothesColor,
      roughness: 0.9
    });

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x20252b,
      roughness: 0.95
    });

    const bootMaterial = new THREE.MeshStandardMaterial({
      color: 0x11151a,
      roughness: 1
    });

    // Body
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.65, 5, 10),
      uniformMaterial
    );

    body.position.y = 1.35;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 16, 12),
      skinMaterial
    );

    head.position.y = 2.08;
    head.castShadow = true;
    group.add(head);

    // Helmet
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.255,
        16,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.55
      ),
      darkMaterial
    );

    helmet.position.y = 2.15;
    helmet.castShadow = true;
    group.add(helmet);

    // Arms
    const armGeometry = new THREE.CapsuleGeometry(
      0.105,
      0.55,
      4,
      8
    );

    const leftArm = new THREE.Mesh(
      armGeometry,
      uniformMaterial
    );

    leftArm.position.set(-0.43, 1.42, 0);
    leftArm.rotation.z = 0.12;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(
      armGeometry,
      uniformMaterial
    );

    rightArm.position.set(0.43, 1.42, 0);
    rightArm.rotation.z = -0.12;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Legs
    const legGeometry = new THREE.CapsuleGeometry(
      0.14,
      0.65,
      4,
      8
    );

    const leftLeg = new THREE.Mesh(
      legGeometry,
      darkMaterial
    );

    leftLeg.position.set(-0.17, 0.55, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(
      legGeometry,
      darkMaterial
    );

    rightLeg.position.set(0.17, 0.55, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Boots
    const bootGeometry = new THREE.BoxGeometry(
      0.25,
      0.15,
      0.4
    );

    const leftBoot = new THREE.Mesh(
      bootGeometry,
      bootMaterial
    );

    leftBoot.position.set(-0.17, 0.13, -0.08);
    group.add(leftBoot);

    const rightBoot = new THREE.Mesh(
      bootGeometry,
      bootMaterial
    );

    rightBoot.position.set(0.17, 0.13, -0.08);
    group.add(rightBoot);

    // Character information
    group.userData = {
      name,
      team,
      isPlayer,
      health: GAME_CONFIG.player.maxHealth,
      maxHealth: GAME_CONFIG.player.maxHealth,
      alive: true,
      state: "idle",
      isSeated: false,
      isMoving: false,
      animationTime: Math.random() * Math.PI * 2,

      parts: {
        body,
        head,
        helmet,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        leftBoot,
        rightBoot
      }
    };

    group.traverse(object => {
      if (object.isMesh) {
        object.frustumCulled = true;
      }
    });

    return group;
  }

  // ========================================
  // CREATE CHARACTER USING EXTERNAL MODEL
  // ========================================

  createModelCharacter(modelName, options = {}) {

    const characterAsset = assets.getModel(modelName);

    if (!characterAsset) {
      return this.createBasicCharacter(options);
    }

    const character = characterAsset.scene;

    character.name = options.name || "Soldier";

    character.userData = {
      ...character.userData,
      name: character.name,
      team: options.team || "blue",
      isPlayer: options.isPlayer || false,
      health: GAME_CONFIG.player.maxHealth,
      maxHealth: GAME_CONFIG.player.maxHealth,
      alive: true,
      state: "idle",
      isSeated: false,
      isMoving: false,
      animationTime: 0
    };

    if (characterAsset.animations.length > 0) {

      const mixer = new THREE.AnimationMixer(character);

      character.userData.mixer = mixer;
      character.userData.animations = characterAsset.animations;

    }

    character.traverse(object => {

      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }

    });

    return character;
  }

  // ========================================
  // CREATE PLAYER
  // ========================================

  createPlayer() {

    const player = this.createBasicCharacter({
      name: "Player",
      team: "blue",
      isPlayer: true
    });

    player.userData.health = 150;
    player.userData.maxHealth = 150;

    this.player = player;

    return player;
  }

  // ========================================
  // CREATE LOBBY CHARACTERS
  // ========================================

  createLobbyCharacters(scene) {

    this.lobbyCharacters = [];

    const totalBots = GAME_CONFIG.lobby.maleBots;

    const columns = 10;
    const spacingX = 2.1;
    const spacingZ = 2.5;

    for (let i = 0; i < totalBots; i++) {

      const character = this.createBasicCharacter({
        name: `Lobby Soldier ${i + 1}`,
        team: "blue"
      });

      const row = Math.floor(i / columns);
      const column = i % columns;

      character.position.set(
        (column - (columns - 1) / 2) * spacingX,
        0,
        row * spacingZ
      );

      character.userData.isSeated = true;
      character.userData.state = "seated";

      this.setSeatedPose(character);

      scene.add(character);

      this.lobbyCharacters.push(character);

    }

    // Player sits after the 39 bots
    const player = this.createPlayer();

    player.position.set(0, 0, 8);

    player.userData.isSeated = true;
    player.userData.state = "seated";

    this.setSeatedPose(player);

    scene.add(player);

    return {
      bots: this.lobbyCharacters,
      player
    };
  }

  // ========================================
  // SEATED CHARACTER POSE
  // ========================================

  setSeatedPose(character) {

    const parts = character.userData.parts;

    if (!parts) return;

    parts.body.position.y = 0.95;
    parts.head.position.y = 1.65;
    parts.helmet.position.y = 1.72;

    parts.leftArm.position.y = 1.02;
    parts.rightArm.position.y = 1.02;

    parts.leftLeg.position.y = 0.35;
    parts.rightLeg.position.y = 0.35;

    parts.leftLeg.rotation.x = -1.1;
    parts.rightLeg.rotation.x = -1.1;

    parts.leftBoot.position.y = 0.05;
    parts.rightBoot.position.y = 0.05;

    character.userData.isSeated = true;
    character.userData.state = "seated";
  }

  // ========================================
  // STAND UP
  // ========================================

  standCharacter(character) {

    if (!character) return;

    const parts = character.userData.parts;

    if (!parts) return;

    parts.body.position.y = 1.35;
    parts.head.position.y = 2.08;
    parts.helmet.position.y = 2.15;

    parts.leftArm.position.y = 1.42;
    parts.rightArm.position.y = 1.42;

    parts.leftLeg.position.y = 0.55;
    parts.rightLeg.position.y = 0.55;

    parts.leftLeg.rotation.x = 0;
    parts.rightLeg.rotation.x = 0;

    parts.leftBoot.position.y = 0.13;
    parts.rightBoot.position.y = 0.13;

    character.userData.isSeated = false;
    character.userData.state = "idle";
  }

  // ========================================
  // CREATE COMBAT CHARACTERS
  // ========================================

  createCombatCharacters(scene) {

    this.combatCharacters = [];

    const blueCount = GAME_CONFIG.battle.blueBots;
    const redCount = GAME_CONFIG.battle.redBots;

    // Blue team bots
    for (let i = 0; i < blueCount; i++) {

      const bot = this.createBasicCharacter({
        name: `Blue Combat Bot ${i + 1}`,
        team: "blue"
      });

      bot.userData.state = "combat";
      bot.userData.isCombatBot = true;

      scene.add(bot);

      this.combatCharacters.push(bot);
    }

    // Red team bots
    for (let i = 0; i < redCount; i++) {

      const bot = this.createBasicCharacter({
        name: `Red Combat Bot ${i + 1}`,
        team: "red"
      });

      bot.userData.state = "combat";
      bot.userData.isCombatBot = true;

      scene.add(bot);

      this.combatCharacters.push(bot);
    }

    return this.combatCharacters;
  }

  // ========================================
  // ANIMATION UPDATE
  // ========================================

  update(deltaTime) {

    for (const character of this.combatCharacters) {

      const mixer = character.userData.mixer;

      if (mixer) {
        mixer.update(deltaTime);
      }

      this.animateBasicCharacter(character, deltaTime);
    }

    if (this.player) {
      this.animateBasicCharacter(this.player, deltaTime);
    }

    for (const character of this.lobbyCharacters) {
      const mixer = character.userData.mixer;

      if (mixer) {
        mixer.update(deltaTime);
      }
    }

  }

  // ========================================
  // BASIC CHARACTER ANIMATION
  // ========================================

  animateBasicCharacter(character, deltaTime) {

    const data = character.userData;

    const parts = data.parts;

    if (!parts || !data.alive || data.isSeated) {
      return;
    }

    data.animationTime += deltaTime;

    if (data.isMoving) {

      const swing = Math.sin(data.animationTime * 9) * 0.45;

      parts.leftLeg.rotation.x = swing;
      parts.rightLeg.rotation.x = -swing;

      parts.leftArm.rotation.x = -swing * 0.7;
      parts.rightArm.rotation.x = swing * 0.7;

    } else {

      parts.leftLeg.rotation.x = THREE.MathUtils.damp(
        parts.leftLeg.rotation.x,
        0,
        8,
        deltaTime
      );

      parts.rightLeg.rotation.x = THREE.MathUtils.damp(
        parts.rightLeg.rotation.x,
        0,
        8,
        deltaTime
      );

    }

  }

  // ========================================
  // REMOVE COMBAT CHARACTERS
  // ========================================

  clearCombatCharacters(scene) {

    for (const character of this.combatCharacters) {

      scene.remove(character);

      character.traverse(object => {

        if (object.isMesh) {
          // Shared materials and geometries are retained.
          // They are disposed when their owner is destroyed.
        }

      });

    }

    this.combatCharacters = [];
  }

  // ========================================
  // DISPOSE MANAGER
  // ========================================

  dispose(scene) {

    this.clearCombatCharacters(scene);

    for (const character of this.lobbyCharacters) {
      scene.remove(character);
    }

    this.lobbyCharacters = [];

    if (this.player) {
      scene.remove(this.player);
      this.player = null;
    }

  }

}

export const characters = new CharacterManager();
