import request from './axios'

export const getHugoConfig = () => {
  return request.get('/config/hugo')
}

export const updateHugoConfig = (data) => {
  return request.put('/config/hugo', data)
}
