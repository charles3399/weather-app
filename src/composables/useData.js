import { ref, watch } from 'vue'
import axios from 'axios'

export default function useData() {
    const icon = ref('fa-solid fa-cloud-sun-rain')
    const weatherData = ref([])
    const cityName = ref('')
    const unitMode = ref('metric')
    const unitText = ref('C')
    const apiKey = ref(import.meta.env.VUE_APP_KEY)
    const loading = ref(true)
    const loadingMessage = ref('What\'s the weather look like? Type a country, city, or town!')
  
  const getWeatherDatav2 = async () => {
    if (!cityName.value) {
      return
    }

    loading.value = true
    icon.value = 'fa-solid fa-magnifying-glass-location'
    loadingMessage.value = 'Searching...'
    cityName.value = cityName.value.trim()

    try {
      const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${cityName.value}&appid=${apiKey.value}&units=${unitMode.value}`)

      weatherData.value = response.data
    } catch (error) {
      // cityName.value = ''
      weatherData.value = []
      loadingMessage.value = error?.response?.data?.message.charAt(0).toUpperCase() + error?.response?.data?.message.slice(1) || 'Sorry, we can\'t find the place you\'re looking for...'
    } finally {
      loading.value = false
      icon.value = ''
    }

  }

  //   const getWeatherData = () => {
  //     if(!cityName.value || weatherData.value.length === 0) {
  //       cityName.value = ''
  //       weatherData.value = []
  //     }
  //     else {
  //       setTimeout(() => {
  //         loading.value = true
  //         icon.value = 'fa-solid fa-magnifying-glass-location'
  //         loadingMessage.value = 'Searching...'
  //         cityName.value = cityName.value.trim()

  //         axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${cityName.value}&appid=${apiKey.value}&units=${unitMode.value}`)
  //           .then((response) => {
  //             setTimeout(() => {
  //               weatherData.value = response.data
  //               loading.value = false
  //             }, 1000);
  //           })
  //           .catch((error) => {
  //             setTimeout(() => {
  //               cityName.value = ''
  //               weatherData.value = []
  //               icon.value = ''
  //               loading.value = false
  //               loadingMessage.value = 'Sorry we can\'t find the place you\'re looking for...'
  //             }, 1000);
  //           })
  //       }, 2000);
  //     }
  // }
  
  const changeUnitv2 = async () => {
    if (!cityName.value) {
      return
    }

    loading.value = true
    unitMode.value === 'metric' ? [unitMode.value = 'imperial', unitText.value = 'F'] : [unitMode.value = 'metric', unitText.value = 'C']
    loadingMessage.value = 'Updating...'

    try {
      const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${cityName.value}&appid=${apiKey.value}&units=${unitMode.value}`)

      weatherData.value = response.data
      icon.value = 'fa-solid fa-temperature-half'
    } catch (error) {
      // cityName.value = ''
      weatherData.value = []
      loadingMessage.value = error?.response?.data?.message.charAt(0).toUpperCase() + error?.response?.data?.message.slice(1) || 'Sorry, we can\'t complete your request...'
    } finally {
      loading.value = false
    }
  }

    // const changeUnit = () => {
    //   if(!cityName.value || weatherData.value.length === 0) {
    //     cityName.value = ''
    //     weatherData.value = []
    //   }
    //   else {
    //     setTimeout(() => {
    //       loading.value = true
    //       unitMode.value === 'metric' ? [unitMode.value = 'imperial', unitText.value = 'F'] : [unitMode.value = 'metric', unitText.value = 'C']
    //       loadingMessage.value = 'Updating...'

    //       axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${cityName.value}&appid=${apiKey.value}&units=${unitMode.value}`)
    //         .then((response) => {
    //           weatherData.value = response.data
    //           icon.value = 'fa-solid fa-temperature-half'
    //           loading.value = false
    //         })
    //         .catch((error) => {
    //           cityName.value = ''
    //           weatherData.value = []
    //           loading.value = false
    //       })
    //     }, 100);
    //   }
    // }

    // watch(()=> cityName.value,
    //   () => {
    //     getWeatherDatav2()
    //   },
    //   { deep: true }
  // )
  
  let debounceTimer = null

  watch(
    () => cityName.value,
    () => {
      if (!cityName.value) return

      if (debounceTimer) clearTimeout(debounceTimer)

      debounceTimer = window.setTimeout(() => {
        getWeatherDatav2()
      }, 600)
    }
  )

    return {
      icon,
      weatherData,
      cityName,
      unitMode,
      unitText,
      apiKey,
      loading,
      loadingMessage,
      // getWeatherData,
      getWeatherDatav2,
      changeUnitv2,
      // changeUnit
    }
}