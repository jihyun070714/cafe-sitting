// 기본 위치 (서울시청 부근)
let currentLocation = [37.5665, 126.9780];
let map;
let markers = [];

// DOM 요소
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');
const locationBtn = document.getElementById('locationBtn');
const cafeInfoCard = document.getElementById('cafeInfoCard');
const closeCardBtn = document.getElementById('closeCardBtn');

// 카페 카드 정보 요소
const cafeNameEl = document.getElementById('cafeName');
const cafeAddressEl = document.getElementById('cafeAddress');
const cafeImageEl = document.getElementById('cafeImage');
const availableSeatsEl = document.getElementById('availableSeats');
const totalSeatsEl = document.getElementById('totalSeats');
const seatChartPath = document.getElementById('seatChartPath');
const statusLabel = document.getElementById('statusLabel');

// 가상의 카페 데이터 생성 함수
function generateDummyCafes(lat, lng, count=10) {
    const cafes = [];
    const names = ["빽다방", "공차", "메가MGC커피", "카페게이트", "투썸플레이스", "스타벅스", "할리스", "이디야커피", "컴포즈커피", "파스쿠찌", "엔제리너스", "탐앤탐스"];
    
    for(let i=0; i<count; i++) {
        // 중심 좌표에서 약간씩 떨어진 위치 생성 (약 1~2km 반경)
        const latOffset = (Math.random() - 0.5) * 0.015;
        const lngOffset = (Math.random() - 0.5) * 0.015;
        
        cafes.push({
            id: i,
            name: names[i % names.length],
            lat: lat + latOffset,
            lng: lng + lngOffset,
            address: "", // 주소는 동적으로 불러옴
            imageColor: `hsl(${Math.random() * 60 + 20}, 40%, 60%)` // 웜톤 위주의 랜덤 배경
        });
    }
    return cafes;
}

// 지도 초기화
function initMap() {
    map = L.map('map', {
        zoomControl: false // 커스텀 줌 컨트롤 사용하거나 숨김
    }).setView(currentLocation, 15);

    // OpenStreetMap 타일 레이어
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors & CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    loadCafes(currentLocation[0], currentLocation[1]);
}

// 마커 아이콘 생성
const createCustomIcon = () => {
    return L.divIcon({
        className: 'custom-marker',
        html: '<i class="ph-fill ph-coffee"></i>',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
    });
};

// 카페 데이터 로드 및 마커 표시
function loadCafes(lat, lng) {
    // 기존 마커 제거
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    const cafes = generateDummyCafes(lat, lng, 12);
    
    cafes.forEach(cafe => {
        const marker = L.marker([cafe.lat, cafe.lng], { icon: createCustomIcon() }).addTo(map);
        
        marker.on('click', () => {
            showCafeInfo(cafe);
        });
        
        markers.push(marker);
    });
}

// 좌석 수에 따른 상태 반환
function getSeatStatus(available, total) {
    const ratio = available / total;
    if (ratio > 0.5) return { text: "여유로움", color: "var(--color-status-good)" };
    if (ratio > 0.2) return { text: "보통", color: "var(--color-status-normal)" };
    return { text: "혼잡함", color: "var(--color-status-bad)" };
}

// 카페 정보 창 띄우기
async function showCafeInfo(cafe) {
    // 임의의 좌석 정보 생성
    const totalSeats = Math.floor(Math.random() * 50) + 20; // 20 ~ 70
    const availableSeats = Math.floor(Math.random() * totalSeats);
    
    // 데이터 바인딩
    cafeNameEl.textContent = cafe.name;
    cafeAddressEl.textContent = "실제 지도 위치 주소 불러오는 중...";
    cafeImageEl.style.backgroundColor = cafe.imageColor;

    // 실제 지도 위치 기반으로 주소 불러오기 (Reverse Geocoding)
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${cafe.lat}&lon=${cafe.lng}&zoom=18&addressdetails=1`);
        const data = await response.json();
        
        if(data && data.address) {
            const addr = data.address;
            const city = addr.city || addr.province || addr.state || '';
            const county = addr.county || addr.borough || '';
            const suburb = addr.suburb || addr.town || addr.village || addr.quarter || '';
            const road = addr.road || '';
            const houseNumber = addr.house_number || '';
            
            const formatted = `${city} ${county} ${suburb} ${road} ${houseNumber}`.trim().replace(/\s+/g, ' ');
            cafeAddressEl.textContent = formatted || data.display_name;
        } else {
            cafeAddressEl.textContent = "상세 주소를 확인할 수 없는 위치입니다.";
        }
    } catch(e) {
        console.error("주소 가져오기 실패", e);
        cafeAddressEl.textContent = "주소 정보를 불러오지 못했습니다.";
    }
    
    availableSeatsEl.textContent = availableSeats;
    totalSeatsEl.textContent = totalSeats;
    
    // 게이지 애니메이션
    const percentage = (availableSeats / totalSeats) * 100;
    seatChartPath.setAttribute('stroke-dasharray', `${percentage}, 100`);
    
    // 상태 텍스트 및 색상
    const status = getSeatStatus(availableSeats, totalSeats);
    statusLabel.textContent = status.text;
    statusLabel.style.color = status.color;
    seatChartPath.style.stroke = status.color;
    availableSeatsEl.style.color = status.color;
    
    // 카드 표시
    cafeInfoCard.classList.remove('hidden');
    
    // 지도를 마커 위치로 부드럽게 이동 (카드를 가리지 않도록 약간 아래로 중심 조정)
    map.panTo([cafe.lat - 0.003, cafe.lng]);
}

// 카드 닫기
closeCardBtn.addEventListener('click', () => {
    cafeInfoCard.classList.add('hidden');
});

// 검색창 UI 로직
searchInput.addEventListener('focus', () => {
    searchResults.classList.remove('hidden');
});

// 외부 클릭 시 검색 결과 숨김
document.addEventListener('click', (e) => {
    if(!e.target.closest('.search-container')) {
        searchResults.classList.add('hidden');
    }
});

// 데모 검색 결과 클릭
searchResults.querySelectorAll('li').forEach(li => {
    li.addEventListener('click', (e) => {
        const lat = parseFloat(li.dataset.lat);
        const lng = parseFloat(li.dataset.lng);
        
        searchInput.value = li.innerText.trim();
        searchResults.classList.add('hidden');
        
        map.setView([lat, lng], 15);
        loadCafes(lat, lng);
    });
});

// 검색창 엔터키 입력 시 실제 지역 검색 (OpenStreetMap Geocoding API)
searchInput.addEventListener('keypress', async (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (!query) return;

        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&q=${encodeURIComponent(query)}`);
            const data = await response.json();
            
            if (data && data.length > 0) {
                const lat = parseFloat(data[0].lat);
                const lng = parseFloat(data[0].lon);
                
                searchResults.classList.add('hidden');
                
                // 검색된 위치로 지도 이동 및 가상 카페 재생성
                map.setView([lat, lng], 15);
                loadCafes(lat, lng);
            } else {
                alert("검색 결과를 찾을 수 없습니다. (예: 역삼동, 해운대구 등 지역명으로 다시 시도해보세요)");
            }
        } catch (error) {
            console.error("검색 오류:", error);
            alert("네트워크 오류가 발생했습니다.");
        }
    }
});

// 내 위치 찾기 (브라우저 Geolocation API 시연)
locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        // UI 피드백
        locationBtn.innerHTML = '<i class="ph ph-spinner-gap"></i>';
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                map.setView([lat, lng], 15);
                loadCafes(lat, lng);
                locationBtn.innerHTML = '<i class="ph ph-crosshair"></i>';
            },
            (error) => {
                alert("위치 정보를 가져올 수 없습니다. 기본 위치를 사용합니다.");
                locationBtn.innerHTML = '<i class="ph ph-crosshair"></i>';
            }
        );
    } else {
        alert("이 브라우저에서는 위치 기반 서비스를 지원하지 않습니다.");
    }
});

// 온보딩(안내 팝업) 로직
const onboardingModal = document.getElementById('onboardingModal');
const closeOnboardingBtn = document.getElementById('closeOnboardingBtn');
const dontShowAgainCheckbox = document.getElementById('dontShowAgainCheckbox');

function initOnboarding() {
    const hideOnboarding = localStorage.getItem('hideCafeSeatOnboarding');
    if (!hideOnboarding) {
        onboardingModal.classList.remove('hidden');
    }

    closeOnboardingBtn.addEventListener('click', () => {
        if (dontShowAgainCheckbox.checked) {
            localStorage.setItem('hideCafeSeatOnboarding', 'true');
        }
        onboardingModal.classList.add('hidden');
    });
}

// 앱 시작
window.onload = () => {
    initMap();
    initOnboarding();
};
