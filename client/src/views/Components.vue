<template>
  <div class="container">
    <div class="row pb-5 text-end">
      <div class="col-12">
        <select v-model="selectComponent">
          <option
            v-for="componentName in components"
            :value="componentName"
            :key="componentName"
          >{{componentName}}</option>
        </select>
        <select v-if="['Game', 'Board'].includes(selectComponent)" v-model="selectScene" class="ms-2">
          <option v-for="(scene, name) in scenes" :value="name" :key="name">{{name}}</option>
        </select>
        <select v-if="['RoleReveal', 'RoleCard', 'RolePeek'].includes(selectComponent)" v-model="selectRole" class="ms-2">
          <option v-for="(role, name) in roles" :value="name" :key="name">{{name}}</option>
        </select>
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'TextInput'">
      <div class="col-12">
        <TextInput buttonText="Enter" placeholder="Name" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'ReadyButton'">
      <div class="col-12">
        <ReadyButton :isPlayerReady="true" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'PlayerReadyBar'">
      <div class="col-12">
        <PlayerReadyBar :players="players" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'RoleReveal'">
      <div class="col-12">
        <RoleReveal
          :players="players"
          :team="roles[selectRole].team"
          :role="roles[selectRole].role"
          :metadata="roles[selectRole].metadata"
          :settings="roles[selectRole].settings"
          :isPlayerReady="true"
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'Lobby'">
      <div class="col-12">
        <Lobby :players="players" :isPlayerReady="true" />
      </div>
    </div>

    <div class="row" v-if="selectComponent == 'Waiting'">
      <div class="col-12">
        <Waiting :lines="['waiting', 'here is another line']" waitingText="Waiting for Ben and Sam." />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'RoomClosed'">
      <div class="col-12">
        <RoomClosed />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'PlayerSelection'">
      <div class="col-12">
        <PlayerSelection
          :body="['player selection', 'here is another line']"
          :players="players"
          :requiredPlayers="2"
          :proposedPlayerIds="['111']"
          buttonText="Propose team"
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'QuestResultReveal'">
      <div class="col-12">
        <QuestResultReveal
          :playerIsOrganiser="true"
          organiserName="Ben"
          :results="[{choice: 'SABOTAGE', revealed: true},{choice: 'SUCCEED', revealed: true},{choice: '', revealed: false},{choice: '', revealed: false}]"
          questResult=""
          :sabotagesToFail="2"
          waitingText="Waiting for Ben and Sam."
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'QuestProposalVoteResult'">
      <div class="col-12">
        <QuestProposalVoteResult
          :names="['Ben', 'Sam']"
          :players="players"
          :proposalAccepted="true"
          :canContinue="true"
          waitingText="Waiting for Ben and Sam."
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'QuestProposalVoteInput'">
      <div class="col-12">
        <QuestProposalVoteInput
          organiser="Sidd"
          :names="['Ben', 'sam']"
          :disagreements="2"
          vote=""
          waitingText="Waiting for Ben and Sam."
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'QuestOutcomeVoteInput'">
      <div class="col-12">
        <QuestOutcomeVoteInput
          :isEvil="true"
          vote=""
          :sabotagesToFail="1"
          :names="['Ben', 'Sam', 'Don', 'hi']"
          waitingText="Waiting for Ben and Sam."
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'Outcome'">
      <div class="col-12">
        <Outcome
          winner="GOOD"
          outcome="The Assassin was not able to identify Merlin. Good has taken the win!"
          chosenName="Sam"
          :players="players"
          :isOwner="true"
          :isPlayerReady="false"
          waitingText="Waiting for Ben and Sam."
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'Board'">
      <div class="col-12">
        <Board :game="game" :players="players" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'VoteHistory'">
      <div class="col-12">
        <VoteHistory :proposals="proposals" :players="players" open />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'RoleCard'">
      <div class="col-12">
        <RoleCard
          :team="roles[selectRole].team"
          :role="roles[selectRole].role"
          :metadata="roles[selectRole].metadata"
          :settings="roles[selectRole].settings"
          :players="players"
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'RolePeek'">
      <div class="col-12">
        <RolePeek
          :team="roles[selectRole].team"
          :role="roles[selectRole].role"
          :metadata="roles[selectRole].metadata"
          :settings="roles[selectRole].settings"
          :players="players"
        />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'ActionBar'">
      <div class="col-12">
        <ActionBar label="Continue" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'ConfirmButton'">
      <div class="col-12">
        <ConfirmButton label="Do it" confirmLabel="Really?" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'AbsentPlayers'">
      <div class="col-12">
        <AbsentPlayers :players="players.slice(0, 2)" playerId="333" :requests="[{ id: '1', playerId: '222', approvedIds: ['444'], needed: 3 }]" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'SeatChooser'">
      <div class="col-12">
        <SeatChooser :players="players.slice(0, 2)" refusal="denied" />
      </div>
    </div>
    <div class="row" v-if="selectComponent == 'Game'">
      <Game
        :game="game"
        :players="players"
        :playerId="player.id"
        :team="player.team"
        :role="player.role"
        :metadata="player.team == 'EVIL' ? ['333'] : []"
        :isOwner="player.id == '111'"
        vote=""
        :isPlayerReady="false"
      />
    </div>
    <div class="row" v-if="selectComponent == 'Title'">
      <Title />
    </div>
    <div class="row" v-if="selectComponent == 'GameOption'">
      <div class="col-12 col-lg-6 offset-lg-3">
        <GameOption
          name="The Resistance: Avalon"
          description="Avalon pits the forces of Good and Evil in a battle to control the future of civilization."
          :minPlayers="5"
          :maxPlayers="10"
          :teams="2"
        />
      </div>
    </div>
  </div>
</template>

<script>
import Waiting from "@/components/common/Waiting.vue";
import TextInput from "@/components/common/TextInput.vue";
import RoomClosed from "@/components/common/RoomClosed.vue";
import ReadyButton from "@/components/common/ReadyButton.vue";
import PlayerSelection from "@/components/common/PlayerSelection.vue";
import PlayerReadyBar from "@/components/common/PlayerReadyBar.vue";
import Lobby from "@/components/common/Lobby.vue";
import RoleReveal from "@/components/avalon/RoleReveal.vue";
import QuestResultReveal from "@/components/avalon/QuestResultReveal.vue";
import QuestProposalVoteResult from "@/components/avalon/QuestProposalVoteResult.vue";
import QuestProposalVoteInput from "@/components/avalon/QuestProposalVoteInput.vue";
import QuestOutcomeVoteInput from "@/components/avalon/QuestOutcomeVoteInput.vue";
import Outcome from "@/components/avalon/Outcome.vue";
import Board from "@/components/avalon/Board.vue";
import VoteHistory from "@/components/avalon/VoteHistory.vue";
import RoleCard from "@/components/avalon/RoleCard.vue";
import RolePeek from "@/components/avalon/RolePeek.vue";
import ActionBar from "@/components/common/ActionBar.vue";
import ConfirmButton from "@/components/common/ConfirmButton.vue";
import SeatChooser from "@/components/common/SeatChooser.vue";
import AbsentPlayers from "@/components/common/AbsentPlayers.vue";
import Game from "@/components/avalon/Game.vue";
import Title from "@/components/index/Title.vue";
import GameOption from "@/components/index/GameOption.vue";

// Every stage of a game, and whose screen is shown.
const scenes = {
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
const roles = {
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

export default {
  name: "Components",
  components: {
    Waiting,
    TextInput,
    RoomClosed,
    ReadyButton,
    PlayerSelection,
    PlayerReadyBar,
    Lobby,
    RoleReveal,
    QuestResultReveal,
    QuestProposalVoteResult,
    QuestProposalVoteInput,
    QuestOutcomeVoteInput,
    Outcome,
    Board,
    VoteHistory,
    RoleCard,
    RolePeek,
    ActionBar,
    ConfirmButton,
    AbsentPlayers,
    SeatChooser,
    Game,
    Title,
    GameOption
  },
  data() {
    return {
      players: [
        { id: "111", name: "Ben", ready: true, vote: "APPROVE", team: "GOOD", role: "MERLIN" },
        { id: "222", name: "Sam", ready: false, vote: "APPROVE", team: "GOOD", role: "GUARD" },
        { id: "333", name: "Adam", ready: true, vote: "REJECT", team: "EVIL", role: "ASSASSIN" },
        { id: "444", name: "Rodney", ready: false, vote: "APPROVE", team: "GOOD", role: "GUARD" }
      ],
      selectComponent: "Waiting",
      components: [
        "Waiting",
        "TextInput",
        "RoomClosed",
        "ReadyButton",
        "PlayerSelection",
        "PlayerReadyBar",
        "Lobby",
        "RoleReveal",
        "QuestResultReveal",
        "QuestProposalVoteResult",
        "QuestProposalVoteInput",
        "QuestOutcomeVoteInput",
        "Outcome",
        "Board",
        "VoteHistory",
        "RoleCard",
        "RolePeek",
        "ActionBar",
        "ConfirmButton",
        "AbsentPlayers",
        "SeatChooser",
        "Game",
        "Title",
        "GameOption"
      ],
      roles,
      selectRole: Object.keys(roles)[0],
      scenes,
      selectScene: Object.keys(scenes)[0],
      questLogs: [
        { id: 1, requiredPlayers: 2, sabotagesToFail: 1, sabotages: 0, organiserId: "222", playerIds: ["111", "222"], result: "SUCCEED" },
        { id: 2, requiredPlayers: 3, sabotagesToFail: 1, sabotages: 1, organiserId: "444", playerIds: ["111", "333", "444"], result: "FAIL" },
        { id: 3, requiredPlayers: 2, sabotagesToFail: 1, sabotages: 0, organiserId: "111", playerIds: [], result: "" },
        { id: 4, requiredPlayers: 4, sabotagesToFail: 2, sabotages: 0, organiserId: "", playerIds: [], result: "" },
        { id: 5, requiredPlayers: 4, sabotagesToFail: 1, sabotages: 0, organiserId: "", playerIds: [], result: "" }
      ],
      proposals: [
        { questId: 1, leaderId: "222", playerIds: ["111", "222"], approvedIds: ["111", "222", "444"], rejectedIds: ["333"], accepted: true },
        { questId: 2, leaderId: "333", playerIds: ["222", "333", "444"], approvedIds: ["333"], rejectedIds: ["111", "222", "444"], accepted: false }
      ]
    };
  },
  computed: {
    player() {
      return this.players.find(p => p.id == scenes[this.selectScene].playerId);
    },
    game() {
      const { state, result = "" } = scenes[this.selectScene];
      return {
        state,
        result,
        settings: { questLogEnabled: true },
        questLogs: this.questLogs,
        proposals: this.proposals,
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
