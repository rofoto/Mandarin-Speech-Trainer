# Install script for directory: G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml

# Set the install prefix
if(NOT DEFINED CMAKE_INSTALL_PREFIX)
  set(CMAKE_INSTALL_PREFIX "C:/Program Files (x86)/whisper.cpp")
endif()
string(REGEX REPLACE "/$" "" CMAKE_INSTALL_PREFIX "${CMAKE_INSTALL_PREFIX}")

# Set the install configuration name.
if(NOT DEFINED CMAKE_INSTALL_CONFIG_NAME)
  if(BUILD_TYPE)
    string(REGEX REPLACE "^[^A-Za-z0-9_]+" ""
           CMAKE_INSTALL_CONFIG_NAME "${BUILD_TYPE}")
  else()
    set(CMAKE_INSTALL_CONFIG_NAME "Release")
  endif()
  message(STATUS "Install configuration: \"${CMAKE_INSTALL_CONFIG_NAME}\"")
endif()

# Set the component getting installed.
if(NOT CMAKE_INSTALL_COMPONENT)
  if(COMPONENT)
    message(STATUS "Install component: \"${COMPONENT}\"")
    set(CMAKE_INSTALL_COMPONENT "${COMPONENT}")
  else()
    set(CMAKE_INSTALL_COMPONENT)
  endif()
endif()

# Is this installation the result of a crosscompile?
if(NOT DEFINED CMAKE_CROSSCOMPILING)
  set(CMAKE_CROSSCOMPILING "FALSE")
endif()

if(NOT CMAKE_INSTALL_LOCAL_ONLY)
  # Include the install script for the subdirectory.
  include("G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/cmake_install.cmake")
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  if(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Dd][Ee][Bb][Uu][Gg])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/Debug/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ee][Aa][Ss][Ee])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/Release/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Mm][Ii][Nn][Ss][Ii][Zz][Ee][Rr][Ee][Ll])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/MinSizeRel/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ww][Ii][Tt][Hh][Dd][Ee][Bb][Ii][Nn][Ff][Oo])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/RelWithDebInfo/ggml.lib")
  endif()
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  if(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Dd][Ee][Bb][Uu][Gg])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/Debug/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ee][Aa][Ss][Ee])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/Release/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Mm][Ii][Nn][Ss][Ii][Zz][Ee][Rr][Ee][Ll])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/MinSizeRel/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ww][Ii][Tt][Hh][Dd][Ee][Bb][Ii][Nn][Ff][Oo])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/RelWithDebInfo/ggml.dll")
  endif()
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/include" TYPE FILE FILES
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cpu.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-alloc.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-backend.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-blas.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cann.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cuda.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-kompute.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-metal.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-rpc.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-sycl.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-vulkan.h"
    )
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  if(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Dd][Ee][Bb][Uu][Gg])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/Debug/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ee][Aa][Ss][Ee])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/Release/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Mm][Ii][Nn][Ss][Ii][Zz][Ee][Rr][Ee][Ll])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/MinSizeRel/ggml.lib")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ww][Ii][Tt][Hh][Dd][Ee][Bb][Ii][Nn][Ff][Oo])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/lib" TYPE STATIC_LIBRARY OPTIONAL FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/src/RelWithDebInfo/ggml.lib")
  endif()
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  if(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Dd][Ee][Bb][Uu][Gg])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/Debug/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ee][Aa][Ss][Ee])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/Release/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Mm][Ii][Nn][Ss][Ii][Zz][Ee][Rr][Ee][Ll])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/MinSizeRel/ggml.dll")
  elseif(CMAKE_INSTALL_CONFIG_NAME MATCHES "^([Rr][Ee][Ll][Ww][Ii][Tt][Hh][Dd][Ee][Bb][Ii][Nn][Ff][Oo])$")
    file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/bin" TYPE SHARED_LIBRARY FILES "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/bin/RelWithDebInfo/ggml.dll")
  endif()
endif()

if(CMAKE_INSTALL_COMPONENT STREQUAL "Unspecified" OR NOT CMAKE_INSTALL_COMPONENT)
  file(INSTALL DESTINATION "${CMAKE_INSTALL_PREFIX}/include" TYPE FILE FILES
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cpu.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-alloc.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-backend.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-blas.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cann.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-cuda.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-kompute.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-metal.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-rpc.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-sycl.h"
    "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/whisper.cpp/ggml/include/ggml-vulkan.h"
    )
endif()

string(REPLACE ";" "\n" CMAKE_INSTALL_MANIFEST_CONTENT
       "${CMAKE_INSTALL_MANIFEST_FILES}")
if(CMAKE_INSTALL_LOCAL_ONLY)
  file(WRITE "G:/00_MANDARIN/tonePracticeApp/DEV/whisper-server/build-cuda12-mmq/ggml/install_local_manifest.txt"
     "${CMAKE_INSTALL_MANIFEST_CONTENT}")
endif()
