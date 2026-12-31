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
    path: '/avalon/:roomId',
    name: 'AvalonGame',
    component: () => import('../views/AvalonGame.vue'),
    props: true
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
