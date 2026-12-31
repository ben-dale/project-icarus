import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Donate from '../views/Donate.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/game/:roomId',
    name: 'GameRoom',
    component: () => import('../views/GameRoom.vue'),
    props: true
  },
  {
    path: '/avalon/:roomId', // links from before there were several games
    redirect: to => ({ name: 'GameRoom', params: to.params })
  },
  {
    path: '/donate',
    name: 'Donate',
    component: Donate
  }
]

if (import.meta.env.DEV) {
  routes.push({
    path: '/components',
    name: 'Components',
    component: () => import('../views/Components.vue')
  })
}

export default createRouter({
  history: createWebHistory(),
  routes
})
