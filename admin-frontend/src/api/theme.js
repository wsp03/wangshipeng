import request from './axios'

export const getThemes = () => {
  return request.get('/themes')
}

export const switchThemeApi = (themeName) => {
  return request.post('/themes/switch', { theme: themeName })
}
