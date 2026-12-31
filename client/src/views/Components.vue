<template>
  <div class="mx-auto flex max-w-md flex-wrap gap-2 p-3">
    <select v-model="selectComponent" :class="select" aria-label="Component">
      <option v-for="(sample, name) in samples" :value="name" :key="name">{{name}}</option>
    </select>
    <select v-if="selectComponent == 'Game'" v-model="selectScene" :class="select" aria-label="Stage">
      <option v-for="(scene, name) in scenes" :value="name" :key="name">{{name}}</option>
    </select>
    <select v-if="['RoleReveal', 'RoleCard', 'RolePeek'].includes(selectComponent)" v-model="selectRole" :class="select" aria-label="Role">
      <option v-for="(role, name) in roles" :value="name" :key="name">{{name}}</option>
    </select>
    <select v-model="selectType" :class="select" aria-label="Game">
      <option v-for="(game, type) in GAMES" :value="type" :key="type">{{game.name}}</option>
    </select>
  </div>
  <div data-sample>
    <component :is="components[selectComponent]" v-if="sample.wholeScreen" :key="selectComponent" v-bind="sample.props">{{sample.text}}</component>
    <GameScreen v-else :key="'framed ' + selectComponent">
      <component :is="components[selectComponent]" v-bind="sample.props">{{sample.text}}</component>
    </GameScreen>
  </div>
</template>

<script>
import { computed } from "vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import { GAMES } from "@/games";

const files = import.meta.glob("../components/**/*.vue", { eager: true, import: "default" });
const components = Object.fromEntries(
  Object.entries(files).map(([path, component]) => [path.split("/").pop().replace(".vue", ""), component])
);

// Every stage of a game, and whose screen is shown.
const allScenes = {
  "Choosing a team (leader)": { state: "QUEST_PROPOSING", playerId: "111" },
  "Choosing a team (others)": { state: "QUEST_PROPOSING", playerId: "222" },
  "Voting on the team": { state: "QUEST_PROPOSAL", playerId: "111" },
  "Result of the vote": { state: "QUEST_PROPOSAL_RESULT", playerId: "111" },
  "On the quest (Good)": { state: "QUEST_STARTED", playerId: "111" },
  "On the quest (Evil)": { state: "QUEST_STARTED", playerId: "333" },
  "Not on the quest": { state: "QUEST_STARTED", playerId: "222" },
  "Revealing votes (leader)": { state: "QUEST_RESULT_REVEAL", playerId: "111" },
  "Revealing votes (others)": { state: "QUEST_RESULT_REVEAL", playerId: "222" },
  "Finding Merlin (Assassin)": { state: "MERLIN_ID", playerId: "333" },
  "Finding Merlin (others)": { state: "MERLIN_ID", playerId: "111" },
  "Good wins": { state: "GAME_OVER", result: "GOOD", playerId: "111" },
  "Evil wins": { state: "GAME_OVER", result: "EVIL", playerId: "111" }
};

// Every role, with the other roles in the game that change its text. metadata
// lists the players the role gets to see.
const percivalEnabled = true;
const morganaEnabled = true;
const oberonEnabled = true;
const good = (role, metadata, settings = {}) => ({ team: "GOOD", role, metadata, settings });
const evil = (role, metadata, settings = {}) => ({ team: "EVIL", role, metadata, settings });
const avalonRoles = {
  "Merlin": good("MERLIN", ["222", "333"]),
  "Merlin (with Percival)": good("MERLIN", ["222", "333"], { percivalEnabled }),
  "Merlin (with Percival, Morgana)": good("MERLIN", ["222", "333"], { percivalEnabled, morganaEnabled }),
  "Percival": good("PERCIVAL", ["222"], { percivalEnabled }),
  "Percival (with Morgana)": good("PERCIVAL", ["222", "333"], { percivalEnabled, morganaEnabled }),
  "Loyal Servant of Arthur": good("GUARD", []),
  "Assassin": evil("ASSASSIN", ["111", "222"]),
  "Assassin (with Oberon)": evil("ASSASSIN", ["111", "222"], { oberonEnabled }),
  "Minion of Mordred": evil("MINION", ["111", "222"]),
  "Minion of Mordred (with Oberon)": evil("MINION", ["111", "222"], { oberonEnabled }),
  "Morgana": evil("MORGANA", ["111", "222"], { morganaEnabled }),
  "Morgana (with Percival)": evil("MORGANA", ["111", "222"], { percivalEnabled, morganaEnabled }),
  "Morgana (with Percival, Oberon)": evil("MORGANA", ["111", "222"], { percivalEnabled, morganaEnabled, oberonEnabled }),
  "Oberon": evil("OBERON", [], { oberonEnabled })
};

const resistanceRoles = {
  "Resistance Member": good("RESISTANCE", []),
  "Spy": evil("SPY", ["111", "222"])
};

const avalonPlayers = [
  { id: "111", name: "Ben", ready: true, vote: "APPROVE", team: "GOOD", role: "MERLIN" },
  { id: "222", name: "Sam", ready: false, vote: "APPROVE", team: "GOOD", role: "GUARD" },
  { id: "333", name: "Adam", ready: true, vote: "REJECT", team: "EVIL", role: "ASSASSIN" },
  { id: "444", name: "Rodney", ready: false, vote: "APPROVE", team: "GOOD", role: "GUARD", absent: true }
];

const questLogs = [
  { id: 1, requiredPlayers: 2, sabotagesToFail: 1, sabotages: 0, organiserId: "222", playerIds: ["111", "222"], result: "SUCCEED" },
  { id: 2, requiredPlayers: 3, sabotagesToFail: 1, sabotages: 1, organiserId: "444", playerIds: ["111", "333", "444"], result: "FAIL" },
  { id: 3, requiredPlayers: 2, sabotagesToFail: 1, sabotages: 0, organiserId: "111", playerIds: [], result: "" },
  { id: 4, requiredPlayers: 4, sabotagesToFail: 2, sabotages: 0, organiserId: "", playerIds: [], result: "" },
  { id: 5, requiredPlayers: 4, sabotagesToFail: 1, sabotages: 0, organiserId: "", playerIds: [], result: "" }
];

const proposals = [
  { questId: 1, leaderId: "222", playerIds: ["111", "222"], approvedIds: ["111", "222", "444"], rejectedIds: ["333"], accepted: true },
  { questId: 2, leaderId: "333", playerIds: ["222", "333", "444"], approvedIds: ["333"], rejectedIds: ["111", "222", "444"], accepted: false }
];

const waitingText = "Waiting for Ben and Sam.";
const lobby = {
  id: "BKRTMZ",
  ownerId: "111",
  game: { settings: { percivalEnabled, morganaEnabled: false, oberonEnabled: false, questLogEnabled: true } }
};

export default {
  name: "Components",
  components: { GameScreen },
  provide() {
    return { words: computed(() => GAMES[this.selectType]) };
  },
  data() {
    return {
      select: "min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2",
      GAMES,
      selectType: "avalon",
      selectComponent: "Game",
      selectRole: Object.keys(avalonRoles)[0],
      selectScene: Object.keys(allScenes)[0]
    };
  },
  watch: {
    selectType() {
      this.selectRole = Object.keys(this.roles)[0];
      this.selectScene = Object.keys(this.scenes)[0];
    }
  },
  created() {
    this.components = components; // not reactive
  },
  computed: {
    sample() {
      return this.samples[this.selectComponent];
    },
    isAvalon() {
      return this.selectType == "avalon";
    },
    roles() {
      return this.isAvalon ? avalonRoles : resistanceRoles;
    },
    scenes() {
      return Object.fromEntries(Object.entries(allScenes).filter(([, scene]) => this.isAvalon || scene.state != "MERLIN_ID"));
    },
    players() {
      return this.isAvalon
        ? avalonPlayers
        : avalonPlayers.map(p => ({ ...p, role: p.team == "GOOD" ? "RESISTANCE" : "SPY" }));
    },
    player() {
      return this.players.find(p => p.id == this.scenes[this.selectScene].playerId);
    },
    // What each component is shown with. wholeScreen: it brings its own frame.
    samples() {
      const { players } = this;
      const room = { ...lobby, game: { ...lobby.game, type: this.selectType } };
      const role = { ...this.roles[this.selectRole], players };
      return {
        Game: {
          wholeScreen: true,
          props: {
            roomId: "BKRTMZ",
            game: this.game,
            players,
            playerId: this.player.id,
            team: this.player.team,
            role: this.player.role,
            metadata: this.player.team == "EVIL" ? ["333"] : [],
            isOwner: true,
            vote: "",
            isPlayerReady: false
          }
        },
        Lobby: { wholeScreen: true, props: { players, room, playerId: "111", minPlayers: 5, isPlayerReady: true } },
        RoleReveal: { wholeScreen: true, props: { ...role, roomId: "BKRTMZ", isOwner: true, isPlayerReady: false } },
        RoleCard: { props: role },
        GameMenu: { props: { roomId: "BKRTMZ", canEnd: true, proposals, players } },
        RolePeek: { props: role },
        PlayerSelection: {
          props: {
            title: "Choose a team",
            body: ["player selection", "here is another line"],
            players,
            requiredPlayers: 2,
            proposedPlayerIds: ["111"],
            buttonText: "Propose team",
            onPlayerSelected: () => {},
            onPlayerDeselected: () => {}
          }
        },
        QuestProposalVoteInput: {
          props: { organiser: "Ben", leaderId: "111", team: players.slice(0, 2), disagreements: 2, vote: "", waitingText }
        },
        QuestProposalVoteResult: {
          props: { names: ["Ben", "Sam"], players, proposalAccepted: true, canContinue: true, waitingText }
        },
        QuestOutcomeVoteInput: { props: { isEvil: true, vote: "", sabotagesToFail: 1, team: players, waitingText } },
        QuestResultReveal: {
          props: {
            playerIsOrganiser: true,
            organiserName: "Ben",
            results: [
              { choice: "SABOTAGE", revealed: true },
              { choice: "SUCCEED", revealed: true },
              { choice: "", revealed: false },
              { choice: "", revealed: false }
            ],
            questResult: "",
            sabotagesToFail: 2,
            waitingText
          }
        },
        Outcome: {
          props: {
            winner: "GOOD",
            outcome: "The Assassin was not able to identify Merlin. Good has taken the win!",
            chosenName: "Sam",
            players,
            isOwner: true,
            isPlayerReady: false,
            waitingText
          }
        },
        VoteHistory: { props: { proposals, players } },
        Waiting: { props: { title: "Waiting", lines: ["waiting", "here is another line"], players, leaderId: "111", waitingText } },
        AbsentPlayers: {
          props: { roomId: "BKRTMZ", canEnd: true, players: players.slice(0, 2), playerId: "333", requests: [{ id: "1", playerId: "222", approvedIds: ["444"], needed: 3 }] }
        },
        SeatChooser: { props: { players: players.slice(0, 2), refusal: "denied" } },
        RoomClosed: {},
        PlayerGrid: { props: { players, leaderId: "222", showReady: true } },
        TextInput: { props: { buttonText: "Enter", placeholder: "Name" } },
        ActionBar: { props: { label: "Continue" } },
        ConfirmButton: { props: { label: "Do it", confirmLabel: "Really?" } },
        ShareButton: { props: { text: "Join my game." } },
        QrCode: { props: { text: "https://example.com/game/BKRTMZ" } },
        ReadyButton: { props: { isPlayerReady: true } },
        Title: {},
        GameOption: {
          props: {
            name: "The Resistance: Avalon",
            description: "Avalon pits the forces of Good and Evil in a battle to control the future of civilization.",
            minPlayers: 5,
            maxPlayers: 10,
            teams: 2
          }
        },
        AppButton: { text: "A button" },
        AppCard: { props: { title: "A card" }, text: "With some text." },
        BottomSheet: { props: { title: "A sheet", open: true }, text: "With some text." },
        ChoiceCard: { props: { icon: "shield", label: "Approve", selected: true } },
        GameIcon: { props: { name: "crown" } },
        GameScreen: { wholeScreen: true, text: "One step of the game." },
        HoldRole: { props: { large: true }, text: "Only visible while held." },
        PlayerToken: { props: { name: "Ben", leader: true, acted: true } },
        QuestTrack: { props: { quests: questLogs, currentId: 3, disagreements: 2, leaders: ["Ben", "Sam"] } },
        StepHeading: { props: { title: "A step", lines: ["What it is about."] } }
      };
    },
    game() {
      const { state, result = "" } = this.scenes[this.selectScene];
      return {
        type: this.selectType,
        state,
        result,
        settings: { questLogEnabled: true },
        questLogs: questLogs,
        proposals: proposals,
        waitingFor: ["222", "444"],
        currentQuest: {
          id: 3,
          requiredPlayers: 2,
          sabotagesToFail: 1,
          disagreements: 2,
          organiserId: "111",
          proposedPlayerIds: state == "MERLIN_ID" ? [] : ["111", "333"],
          proposalAccepted: true,
          votes: [
            { choice: "SUCCEED", revealed: true },
            { choice: "", revealed: false }
          ],
          result: ""
        }
      };
    }
  }
};
</script>
