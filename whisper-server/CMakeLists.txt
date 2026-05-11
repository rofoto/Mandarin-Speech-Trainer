cmake_minimum_required(VERSION 3.16)
project(whisper-server LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# whisper.cpp source
add_subdirectory(whisper.cpp EXCLUDE_FROM_ALL)

add_executable(whisper-server main.cpp)
target_link_libraries(whisper-server PRIVATE whisper)

if(WIN32)
    target_compile_definitions(whisper-server PRIVATE _CRT_SECURE_NO_WARNINGS)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()
